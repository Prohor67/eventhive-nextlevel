/* ⚗️ Project SENKU · EventHive — booking business logic
 * Seat inventory changes run inside a transaction that locks the event row
 * (SELECT ... FOR UPDATE), so two buyers can never both take the last seat.
 * Lock order is always event → booking to avoid deadlocks.
 */
import { pool, withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { AuthUser } from "../../types/auth.types";
import { eventRepository } from "../event/event.repository";
import { bookingRepository } from "./booking.repository";
import { BookingRow, CreateBookingInput, UserBookingView } from "./booking.interface";

const hasPassed = (date: Date): boolean => date.getTime() <= Date.now();

export const bookingService = {
  async create(input: CreateBookingInput, user: AuthUser): Promise<BookingRow> {
    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(client, input.event_id);
      if (!event) throw AppError.notFound("Event not found");

      if (event.organizer_id === user.id) {
        throw AppError.forbidden("Forbidden: organizers cannot book tickets for their own events");
      }

      if (hasPassed(event.date)) {
        throw AppError.badRequest("Cannot book tickets for an event that has already taken place");
      }

      if (event.available_seats < input.tickets_booked) {
        throw AppError.badRequest(
          event.available_seats === 0
            ? "Event is sold out"
            : `Insufficient available seats for this event (only ${event.available_seats} left)`,
        );
      }

      await eventRepository.adjustAvailableSeats(client, event.id, -input.tickets_booked);
      return bookingRepository.create(client, event.id, user.id, input.tickets_booked);
    });
  },

  async listMine(user: AuthUser): Promise<UserBookingView[]> {
    return bookingRepository.findByAttendee(user.id);
  },

  async cancel(bookingId: number, user: AuthUser): Promise<BookingRow> {
    // 404 → 403 checks first, without holding locks.
    const preview = await bookingRepository.findById(pool, bookingId);
    if (!preview) throw AppError.notFound("Booking not found");
    if (preview.attendee_id !== user.id) {
      throw AppError.forbidden("Forbidden: this booking belongs to another user");
    }

    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(client, preview.event_id);
      const booking = await bookingRepository.findById(client, bookingId, true);
      if (!event || !booking) throw AppError.notFound("Booking not found");

      if (booking.status === "cancelled") {
        throw AppError.conflict("Booking is already cancelled");
      }

      if (hasPassed(event.date)) {
        throw AppError.badRequest("Cannot cancel a booking after the event has started");
      }

      const cancelled = await bookingRepository.markCancelled(client, booking.id);
      await eventRepository.adjustAvailableSeats(client, event.id, booking.tickets_booked);
      return cancelled;
    });
  },
};
