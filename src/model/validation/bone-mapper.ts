import {
  BONE_NAME_CANDIDATES,
  EXCLUDE_SUBSTRINGS,
  VRM_TO_CANONICAL,
} from '@src/model/validation/bone-name-candidates.const';
import { CANONICAL_BONES } from '@src/model/validation/canonical-bones.const';
import { GltfNode } from '@src/model/validation/glb-parser.helper';
import { RIGANYTHING_CANONICAL_BONE_MAP } from '@src/model/validation/riganything-bone-map.const';

export type BoneMapReport = {
  tier: string;
  tiersUsed: string[];
  resolved: number;
  total: number;
  missing: string[];
  matchedBy: Record<string, string>;
  warnings: string[];
  targetBoneCount: number;
  targetBones: string[];
};

const SIDE_TOKEN_SPLIT = /[^a-z0-9]+/;

/**
 * Ported (minus the topology-fallback tier) from actomesh-engine's
 * `retargeting/bone_map.py::resolve_target_bone_map` — keep the name/VRM/
 * RigAnything logic in sync with that file. Topology fallback (inferring
 * bones from the unnamed node hierarchy) is intentionally NOT ported here:
 * it's a heavier graph algorithm best left to the engine, which remains the
 * authoritative validator. When name-based tiers can't resolve every bone,
 * this reports incomplete coverage rather than guessing further.
 */
function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function tokens(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .split(SIDE_TOKEN_SPLIT)
      .filter((part) => part.length > 0)
  );
}

function sideOfName(name: string): 'left' | 'right' | null {
  const lowered = name.toLowerCase();
  if (lowered.includes('left')) {
    return 'left';
  }
  if (lowered.includes('right')) {
    return 'right';
  }
  const parts = tokens(name);
  if (parts.has('l')) {
    return 'left';
  }
  if (parts.has('r')) {
    return 'right';
  }
  const normalized = normalizeName(name);
  if (normalized.endsWith('l')) {
    return 'left';
  }
  if (normalized.endsWith('r')) {
    return 'right';
  }
  return null;
}

function requiredSide(canonical: string): 'left' | 'right' | null {
  if (canonical.startsWith('left_')) {
    return 'left';
  }
  if (canonical.startsWith('right_')) {
    return 'right';
  }
  return null;
}

function nameMatch(
  canonical: string,
  boneNames: string[],
  used: Set<string>
): [string, string] | null {
  const side = requiredSide(canonical);
  const candidates = BONE_NAME_CANDIDATES[canonical] ?? [];
  const normalizedNames = new Map<string, string>();
  for (const name of boneNames) {
    normalizedNames.set(normalizeName(name), name);
  }

  for (const candidate of candidates) {
    const exact = normalizedNames.get(normalizeName(candidate));
    if (
      exact !== undefined &&
      !used.has(exact) &&
      (side === null || sideOfName(exact) === side)
    ) {
      return [exact, `name_exact:${candidate}`];
    }
  }

  for (const candidate of candidates) {
    const normalizedCandidate = normalizeName(candidate);
    for (const name of boneNames) {
      if (used.has(name)) {
        continue;
      }
      const normalizedName = normalizeName(name);
      if (!normalizedName.includes(normalizedCandidate)) {
        continue;
      }
      if (side !== null && sideOfName(name) !== side) {
        continue;
      }
      const excluded = EXCLUDE_SUBSTRINGS[canonical] ?? [];
      if (
        excluded.some((blocked) => normalizedName.includes(blocked))
      ) {
        continue;
      }
      return [name, `name_substring:${candidate}`];
    }
  }

  return null;
}

function nodeNameFromVrmValue(
  value: unknown,
  nodes: GltfNode[],
  availableNames: Set<string>
): string | null {
  if (typeof value === 'string') {
    return availableNames.has(value) ? value : null;
  }
  if (typeof value === 'number') {
    const candidate = nodes[value]?.name;
    return candidate && availableNames.has(candidate)
      ? candidate
      : null;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['bone', 'name']) {
      const candidate = record[key];
      if (
        typeof candidate === 'string' &&
        availableNames.has(candidate)
      ) {
        return candidate;
      }
    }
    if ('node' in record) {
      return nodeNameFromVrmValue(record.node, nodes, availableNames);
    }
  }
  return null;
}

function vrmHumanBones(
  extensions: Record<string, unknown> | undefined
): Record<string, unknown> {
  const vrmc = extensions?.VRMC_vrm as
    | { humanoid?: { humanBones?: unknown } }
    | undefined;
  const vrmcHumanBones = vrmc?.humanoid?.humanBones;
  if (
    vrmcHumanBones &&
    typeof vrmcHumanBones === 'object' &&
    !Array.isArray(vrmcHumanBones)
  ) {
    return vrmcHumanBones as Record<string, unknown>;
  }

  const vrm0 = extensions?.VRM as
    | { humanoid?: { humanBones?: unknown } }
    | undefined;
  const vrm0HumanBones = vrm0?.humanoid?.humanBones;
  if (Array.isArray(vrm0HumanBones)) {
    const out: Record<string, unknown> = {};
    for (const item of vrm0HumanBones) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).bone === 'string'
      ) {
        out[(item as Record<string, unknown>).bone as string] = item;
      }
    }
    return out;
  }

  return {};
}

function resolveVrm(
  extensions: Record<string, unknown> | undefined,
  nodes: GltfNode[],
  availableNames: Set<string>
): {
  mapping: Record<string, string>;
  matchedBy: Record<string, string>;
  warnings: string[];
} {
  const mapping: Record<string, string> = {};
  const matchedBy: Record<string, string> = {};
  const warnings: string[] = [];

  for (const [vrmName, value] of Object.entries(
    vrmHumanBones(extensions)
  )) {
    const canonical = VRM_TO_CANONICAL[vrmName];
    if (!canonical) {
      continue;
    }
    const targetName = nodeNameFromVrmValue(
      value,
      nodes,
      availableNames
    );
    if (!targetName) {
      warnings.push(
        `VRM humanoid bone ${vrmName} did not resolve to an armature bone`
      );
      continue;
    }
    mapping[canonical] = targetName;
    matchedBy[canonical] = `vrm:${vrmName}`;
  }

  return { mapping, matchedBy, warnings };
}

export function resolveTargetBoneMap(
  boneNames: string[],
  nodes: GltfNode[],
  extensions: Record<string, unknown> | undefined,
  overrides: Record<string, string> = {}
): { mapping: Record<string, string>; report: BoneMapReport } {
  const available = new Set(boneNames);
  const { mapping, matchedBy, warnings } = resolveVrm(
    extensions,
    nodes,
    available
  );
  const tiersUsed: string[] = Object.keys(mapping).length
    ? ['vrm']
    : [];

  if (Object.keys(mapping).length === 0) {
    const riganythingTargets = Object.values(
      RIGANYTHING_CANONICAL_BONE_MAP
    );
    if (riganythingTargets.every((target) => available.has(target))) {
      Object.assign(mapping, RIGANYTHING_CANONICAL_BONE_MAP);
      for (const canonical of Object.keys(
        RIGANYTHING_CANONICAL_BONE_MAP
      )) {
        matchedBy[canonical] = 'riganything';
      }
      tiersUsed.push('riganything');
    }
  }

  const used = new Set(Object.values(mapping));
  let nameMatches = 0;
  for (const canonical of CANONICAL_BONES) {
    if (canonical in mapping) {
      continue;
    }
    const found = nameMatch(canonical, boneNames, used);
    if (!found) {
      continue;
    }
    const [targetName, reason] = found;
    mapping[canonical] = targetName;
    matchedBy[canonical] = reason;
    used.add(targetName);
    nameMatches += 1;
  }
  if (nameMatches) {
    tiersUsed.push('name');
  }

  for (const [canonical, target] of Object.entries(overrides)) {
    if (!CANONICAL_BONES.includes(canonical)) {
      warnings.push(
        `unknown canonical override ignored: ${canonical}`
      );
      continue;
    }
    if (!available.has(target)) {
      warnings.push(
        `override target missing for ${canonical}: ${target}`
      );
      continue;
    }
    mapping[canonical] = target;
    matchedBy[canonical] = 'override';
  }

  const missing = CANONICAL_BONES.filter(
    (canonical) => !(canonical in mapping)
  );
  const uniqueTiers = [...new Set(tiersUsed)];
  let tier = 'unresolved';
  if (uniqueTiers.length === 1 && missing.length === 0) {
    tier = uniqueTiers[0] ?? tier;
  } else if (tiersUsed.length) {
    tier = 'mixed';
  }

  const report: BoneMapReport = {
    tier,
    tiersUsed,
    resolved: Object.keys(mapping).length,
    total: CANONICAL_BONES.length,
    missing,
    matchedBy,
    warnings,
    targetBoneCount: boneNames.length,
    targetBones: boneNames,
  };

  return { mapping, report };
}
