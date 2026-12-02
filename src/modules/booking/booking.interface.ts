/* ⚗️ Project SENKU · EventHive — booking module types */

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // NUMERIC(12,2) → string, e.g. "3000.00"
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

/** Shape for GET /api/v1/bookings items. */
export interface UserBookingView {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

export interface CreateBookingInput {
  event_id: number;
  tickets_booked: number;
}
