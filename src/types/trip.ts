export type MainTab = 'itinerary' | 'bookings' | 'budget' | 'research';

export type IslandType = 'bigisland' | 'oahu';

export type ScheduleCategory = '관광' | '맛집' | '숙소' | '이동' | '쇼핑' | '이벤트';

export type Currency = 'KRW' | 'USD';

export type ExpenseCategory = '숙소' | '항공' | '교통·렌트' | '관광·투어' | '식비·쇼핑';

export type ExpenseStatus = '사전확정' | '현장예상' | '지출완료';

export type ClipRegion = 'bigisland' | 'oahu' | 'general';

export interface ScheduleItem {
  id: string;
  time: string;
  category: ScheduleCategory;
  title: string;
  transport: string;
  memo: string;
  lat: number;
  lng: number;
  address?: string;
  placeId?: string;
  linkedClipIds?: string[];
}

export interface TripDay {
  day: number;
  dateStr: string;
  island: IslandType;
  title: string;
  subtitle: string;
  items: ScheduleItem[];
}

export interface RentalCarInfo {
  status: '차종 미정' | '확정';
  model: string;
  company: string;
  pickup: string;
  dropoff: string;
  driver: string;
  memo: string;
}

export interface HotelInfo {
  id: string;
  region: string;
  island: IslandType;
  name: string;
  engName: string;
  nights: string;
  checkIn: string;
  checkOut: string;
  priceText: string;
  perks: string;
  memo: string;
}

export interface FlightInfo {
  id: string;
  leg: string;
  airline: string;
  code: string;
  from: string;
  to: string;
  date: string;
  time: string;
  memo: string;
}

export interface ExpenseItem {
  id: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  currency: Currency;
  status: ExpenseStatus;
  linkedDay?: number;
  linkedItemId?: string;
  linkedHotelId?: string;
  memo: string;
}

export interface BlogClip {
  id: string;
  title: string;
  url: string;
  region: ClipRegion;
  category: ScheduleCategory | '팁';
  notes: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  category: '필수서류' | '의류·방한' | '상비약·기타';
  text: string;
  done: boolean;
}

export interface MemoItem {
  id: string;
  tag: string;
  tagColor: 'amber' | 'blue' | 'green';
  title: string;
  content: string;
}

export interface TripState {
  tripTitle: string;
  dateRangeLabel: string;
  exchangeRate: number; // 1 USD -> KRW
  rentalCar: RentalCarInfo;
  hotels: HotelInfo[];
  flights: FlightInfo[];
  days: TripDay[];
  expenses: ExpenseItem[];
  blogClips: BlogClip[];
  checklist: ChecklistItem[];
  memos: MemoItem[];
}
