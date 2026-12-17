/**
 * Default event cover photos (CC / Unsplash). Override per event in Admin → Festival events.
 */
export const STOCK_EVENT_IMAGES: Record<string, string> = {
  housy:
    "https://images.unsplash.com/photo-1606491956689-2ea866880667?auto=format&fit=crop&w=960&q=80",
  "bhogi-manta":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Bhogi_Festival_Bon_Fire_1.jpg/960px-Bhogi_Festival_Bon_Fire_1.jpg",
  rangoli:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Diwali_Decorations_Kolam_Rangoli_Hyderabad_India.jpg/960px-Diwali_Decorations_Kolam_Rangoli_Hyderabad_India.jpg",
  "movie-night":
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=960&q=80",
  kolatam:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Kolatam_performance_in_Janapada_Jathara_%282019%29_05.jpg/960px-Kolatam_performance_in_Janapada_Jathara_%282019%29_05.jpg",
  lottery:
    "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=960&q=80",
  cricket:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Kerala_Backwaters_Cricket.JPG/960px-Kerala_Backwaters_Cricket.JPG",
  "more-programmes":
    "https://images.unsplash.com/photo-1529107386315-e1a2cc48af20?auto=format&fit=crop&w=960&q=80",
  default:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Diwali_Decorations_Kolam_Rangoli_Hyderabad_India.jpg/960px-Diwali_Decorations_Kolam_Rangoli_Hyderabad_India.jpg",
};

export function stockImageUrlForSlug(slug: string): string {
  return STOCK_EVENT_IMAGES[slug] ?? STOCK_EVENT_IMAGES.default;
}