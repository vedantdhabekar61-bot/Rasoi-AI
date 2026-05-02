export interface Recipe {
  name: string;
  hindiName: string;
  ingredients: string[];
  steps: string[];
  videoSearchQuery: string;
}

export interface SuggestionResponse {
  dishes: {
    name: string;
    description: string;
    hindiName: string;
  }[];
}
