/**
 * Ported from actomesh-engine's `retargeting/canonical_clip.py`
 * (CANONICAL_BONE_PARENTS / CANONICAL_BONES) — keep in sync with that file.
 */
export const CANONICAL_BONE_PARENTS: Record<string, string | null> = {
  hips: null,
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  left_shoulder: 'chest',
  left_upper_arm: 'left_shoulder',
  left_lower_arm: 'left_upper_arm',
  left_hand: 'left_lower_arm',
  right_shoulder: 'chest',
  right_upper_arm: 'right_shoulder',
  right_lower_arm: 'right_upper_arm',
  right_hand: 'right_lower_arm',
  left_upper_leg: 'hips',
  left_lower_leg: 'left_upper_leg',
  left_foot: 'left_lower_leg',
  left_toes: 'left_foot',
  right_upper_leg: 'hips',
  right_lower_leg: 'right_upper_leg',
  right_foot: 'right_lower_leg',
  right_toes: 'right_foot',
};

export const CANONICAL_BONES: readonly string[] = Object.keys(
  CANONICAL_BONE_PARENTS
);
