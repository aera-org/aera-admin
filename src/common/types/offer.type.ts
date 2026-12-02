export interface IFirstPurchaseOfferSettings {
  subscriptionDiscount: number;
  airDiscount: number;
  activeDays: number;
  // the offer goes out by itself when a user becomes eligible
  autoSend: boolean;
  hours: number;
}

export interface IFirstPurchaseOfferDay {
  // UTC day, YYYY-MM-DD
  day: string;
  sent: number;
  purchases: number;
  // stars
  revenue: number;
}

export interface IFirstPurchaseOfferStats {
  settings: IFirstPurchaseOfferSettings;
  sent: number;
  purchases: number;
  buyers: number;
  // buyers / sent, percent
  conversion: number;
  // stars
  revenue: number;
  isBroadcasting: boolean;
  byDay: IFirstPurchaseOfferDay[];
}

export interface IFirstPurchaseOfferQuery {
  // UTC dates, YYYY-MM-DD; both inclusive
  start?: string;
  end?: string;
}
