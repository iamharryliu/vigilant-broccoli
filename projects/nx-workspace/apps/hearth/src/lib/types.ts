export type Home = {
  id: number;
  name: string;
  description: string;
  isOwner?: boolean;
};

export const HOME_ROLE = {
  OWNER: 'HOME_OWNER',
  MEMBER: 'HOME_MEMBER',
  ADMIN: 'HOME_ADMIN',
} as const;

export type HomeRole = (typeof HOME_ROLE)[keyof typeof HOME_ROLE];

export const MEMBER_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
} as const;

// `requested` rows came from a join link that needs approval; only an
// owner/admin may accept them, never the requester.
export const MEMBER_ORIGIN = {
  INVITED: 'invited',
  REQUESTED: 'requested',
} as const;

export type MemberStatus = (typeof MEMBER_STATUS)[keyof typeof MEMBER_STATUS];
export type MemberOrigin = (typeof MEMBER_ORIGIN)[keyof typeof MEMBER_ORIGIN];

export type HomeMember = {
  id: string;
  email: string;
  status: MemberStatus;
  origin?: MemberOrigin;
  role: HomeRole;
  createdAt: string;
};

export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  start: string;
  end: string;
  allDay: boolean;
  color: string | null;
  googleEventId: string | null;
  leisureActivityId: string | null;
  projectId?: string | null;
  mealId?: string | null;
  kitchenEvent?: boolean;
  homeId: number;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const LEISURE_CATEGORIES = [
  'Movies',
  'Shows',
  'Crafts',
  'Games',
  'Outdoors',
  'Music',
  'Books',
  'Other',
] as const;

export type LeisureCategory = (typeof LEISURE_CATEGORIES)[number];

export interface LeisureActivity {
  id: string;
  title: string;
  description: string | null;
  category: LeisureCategory;
  position: number;
  homeId: number;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const RESOURCE_CATEGORIES = [
  'Vehicle',
  'Room',
  'Equipment',
  'Electronics',
  'Furniture',
  'Tool',
  'Other',
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export interface Resource {
  id: string;
  name: string;
  description: string | null;
  category: ResourceCategory;
  quantity: number;
  homeId: number;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceBooking {
  id: string;
  resourceId: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  homeId: number;
  calendarEventId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdRule {
  id: string;
  name: string;
  description: string | null;
  position: number;
  homeId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  name: string;
  completed: boolean;
  completedAt: string | null;
  position: number;
  homeId: number;
  createdAt: string;
  updatedAt: string;
  /** Only returned by assignable checklists (one-off tasks). */
  assignedUserId?: string | null;
}

export const KITCHEN_PROJECT_KINDS = [
  'FERMENT',
  'PROOF',
  'MARINATE',
  'THAW',
  'COMPONENT',
] as const;

export type KitchenProjectKind = (typeof KITCHEN_PROJECT_KINDS)[number];

export const KITCHEN_PROJECT_LOCATIONS = [
  'COUNTER',
  'FRIDGE',
  'FREEZER',
  'PANTRY',
] as const;

export type KitchenProjectLocation = (typeof KITCHEN_PROJECT_LOCATIONS)[number];

export const KITCHEN_PROJECT_RESOLUTIONS = ['USED', 'DISCARDED'] as const;

export type KitchenProjectResolution =
  (typeof KITCHEN_PROJECT_RESOLUTIONS)[number];

export interface KitchenProjectItem {
  id: string;
  name: string;
  kind: KitchenProjectKind;
  location: KitchenProjectLocation;
  notes: string | null;
  startedAt: string;
  readyAt: string | null;
  useByAt: string | null;
  resolution: KitchenProjectResolution | null;
  resolvedAt: string | null;
  homeId: number;
  createdAt: string;
  updatedAt: string;
}

export interface WhereIsRoom {
  id: string;
  homeId: number;
  name: string;
}

export const WHERE_IS_NOTE_CATEGORY = {
  LOW_SUPPLY: 'low_supply',
  CHECKED_OUT: 'checked_out',
} as const;

export type WhereIsNoteCategory =
  (typeof WHERE_IS_NOTE_CATEGORY)[keyof typeof WHERE_IS_NOTE_CATEGORY];

export interface WhereIsNote {
  id: string;
  text: string;
  category: WhereIsNoteCategory | null;
  createdAt: string;
}

export interface WhereIsItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  homeId: number;
  roomId: string | null;
  imageUrls: string[];
  imageKeys: string[];
  thumbnailUrl: string | null;
  notes: WhereIsNote[];
  createdAt: string;
}

export const DOC_CATEGORIES = [
  'Insurance',
  'Warranty',
  'Manual',
  'Contract',
  'Receipt',
  'Permit',
  'Photo',
  'Other',
] as const;

export type DocCategory = (typeof DOC_CATEGORIES)[number];

export interface HomeDocFile {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
  createdAt: string;
}

export interface HomeDoc {
  id: string;
  name: string;
  description: string | null;
  category: DocCategory;
  homeId: number;
  files: HomeDocFile[];
  createdAt: string;
  updatedAt: string;
}

export const MEAL_CATEGORIES = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snack',
  'Dessert',
  'Other',
] as const;

export type MealCategory = (typeof MEAL_CATEGORIES)[number];

export interface Meal {
  id: string;
  title: string;
  description: string | null;
  category: MealCategory;
  servings: number | null;
  homeId: number;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const PROJECT_CATEGORIES = [
  'Renovation',
  'Painting',
  'Furniture',
  'Plumbing',
  'Electrical',
  'Garden',
  'Cleaning',
  'Other',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = ['Todo', 'In Progress', 'Done'] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface HomeProject {
  id: string;
  title: string;
  description: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  homeId: number;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PriceEntry {
  id: string;
  price: number;
  store: string | null;
  purchasedAt: string;
  createdAt: string;
}

export interface PriceItem {
  id: string;
  name: string;
  category: string | null;
  unit: string | null;
  homeId: number;
  entries: PriceEntry[];
  createdAt: string;
  updatedAt: string;
}

export const RECEIPT_CATEGORIES = [
  'Produce',
  'Dairy',
  'Meat',
  'Bakery',
  'Frozen',
  'Beverages',
  'Snacks',
  'Household',
  'Personal Care',
  'Other',
] as const;

export const DEFAULT_RENAME_LANGUAGE = 'English';

export const RENAME_LANGUAGES = [
  'English',
  'Swedish',
  'French',
  'German',
  'Spanish',
  'Italian',
  'Danish',
  'Norwegian',
  'Simplified Chinese',
] as const;

// Persisted on the Supabase user, so the preference follows the account rather
// than the browser.
export const RENAME_ENABLED_KEY = 'receipt_rename_enabled';
export const RENAME_LANGUAGE_KEY = 'receipt_rename_language';

export interface ReceiptItem {
  id: string;
  name: string;
  originalName: string | null;
  category: string | null;
  unit: string | null;
  quantity: number;
  unitPrice: number | null;
  totalPrice: number;
  priceItemId: string | null;
  lineOrder: number;
}

export interface ReceiptTax {
  id: string;
  rate: number;
  taxAmount: number | null;
  netAmount: number | null;
  grossAmount: number | null;
}

export interface Receipt {
  id: string;
  homeId: number;
  merchantId: string | null;
  merchantName: string | null;
  merchantAddress: string | null;
  purchasedAt: string;
  currency: string;
  taxInclusive: boolean;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  notes: string | null;
  items: ReceiptItem[];
  taxes: ReceiptTax[];
  imageKeys: string[];
  imageUrls: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Whiteboard {
  content: string;
  homeId: number;
  updatedAt: string;
}
