export type FoodType = "veg";

export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  type: FoodType;
  isBestseller: boolean;
  isAvailable: boolean;
  isEnabled?: boolean;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
}

export interface RestaurantInfo {
  name: string;
  description: string;
  logo: string;
  address: string;
  phone: string;
  whatsapp: string;
  openingTime: string;
  closingTime: string;
  googleMapsUrl: string;
  instagramUrl: string;
  theme?: ThemeConfig;
}

export interface MenuFile {
  items: MenuItem[];
}

export interface CategoriesFile {
  categories: Category[];
}

export type StorageSource = "github" | "local-fallback";

export interface GitHubConfigStatus {
  configured: boolean;
  owner: string | null;
  repo: string | null;
  branch: string;
  missingVars: string[];
}

export interface MenuBundle {
  menu: MenuItem[];
  categories: Category[];
  restaurant: RestaurantInfo;
  source: StorageSource;
  githubStatus: GitHubConfigStatus;
  warning?: string;
}
