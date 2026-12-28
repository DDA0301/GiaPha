export type Gender = 'male' | 'female' | 'other'
export type RelationshipType = 'marriage' | 'biological_child' | 'adopted_child'
export type UserRole = 'admin' | 'editor' | 'member'

export interface Profile {
  id: string
  role: UserRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export type TreeRole = UserRole

export interface Tree {
  id: string
  name: string
  description: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface AccessibleTree {
  id: string
  name: string
  description: string | null
  role: TreeRole
}

export interface TreeMemberInfo {
  user_id: string
  email: string
  role: TreeRole
  created_at: string
}

export interface TreeAssignableUser {
  user_id: string
  email: string
}

export interface TreeShare {
  id: string
  tree_id: string
  label: string | null
  root_person_id: string | null
  include_notes: boolean
  expires_at: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  last_viewed_at: string | null
  view_count: number
}

export interface AdminUserData {
  id: string
  email: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Person {
  id: string
  tree_id?: string
  full_name: string
  gender: Gender
  birth_year: number | null
  birth_month: number | null
  birth_day: number | null
  death_year: number | null
  death_month: number | null
  death_day: number | null
  avatar_url: string | null
  note: string | null
  created_at: string
  updated_at: string

  // Private fields (optional, as they might not be returned for members)
  phone_number?: string | null
  occupation?: string | null
  current_residence?: string | null

  // Lunar Date
  death_lunar_year: number | null
  death_lunar_month: number | null
  death_lunar_day: number | null

  // New fields
  is_deceased: boolean
  is_in_law: boolean
  birth_order: number | null
  generation: number | null
  other_names: string | null
  /** Where the member is buried; missing on databases not upgraded yet. */
  burial_place?: string | null
}

export interface Relationship {
  id: string
  tree_id?: string
  type: RelationshipType
  person_a: string // UUID
  person_b: string // UUID
  note?: string | null
  created_at: string
  updated_at: string
}

// Helper types for UI
export interface PersonWithDetails extends Person {
  spouses?: Person[]
  children?: Person[]
  parents?: Person[]
}

export interface GalleryItem {
  id: string
  tree_id?: string
  title: string
  description: string | null
  image_url: string
  event_date: string | null // ISO string or date string
  created_at: string
  created_by: string | null
  // Storage path used to create signed URLs and delete the object.
  storage_path?: string
  // True when no signed URL could be made for the image (it is not shown).
  image_error?: boolean
  // Ids of the members tagged in the photo (filled by attachGalleryTags).
  person_ids?: string[]
}
