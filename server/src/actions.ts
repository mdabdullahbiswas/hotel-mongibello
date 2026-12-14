import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// The hotel's own published room catalog: nightly price in taka (BDT),
// how many guests each room sleeps, and how many such rooms exist.
export const ROOM_CATALOG: Record<
  string,
  { price: number; capacity: number; inventory: number; size: number }
> = {
  "etna-suite": { price: 48500, capacity: 3, inventory: 3, size: 68 },
  "sea-view-deluxe": { price: 32750, capacity: 2, inventory: 6, size: 46 },
  "garden-classic": { price: 21900, capacity: 2, inventory: 8, size: 34 },
  "palace-family": { price: 56400, capacity: 5, inventory: 2, size: 92 },
};

const dateRe = /^\d{4}-\d{2}-\d{2}$/;

function nightsBetween(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00Z`).getTime();
  const b = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

const bookingShape = z.object({
  id: z.number(),
  code: z.string(),
  roomId: z.string(),
  guestName: z.string(),
  phone: z.string(),
  checkIn: z.string(),
  checkOut: z.string(),
  guests: z.number(),
  nights: z.number(),
  total: z.number(),
  payment: z.enum(["bkash", "nagad", "card", "cash"]),
  status: z.enum(["confirmed", "cancelled"]),
  createdAt: z.string(),
});

type BookingRow = typeof schema.bookings.$inferSelect;

function toBooking(row: BookingRow): z.infer<typeof bookingShape> {
  return {
    id: row.id,
    code: row.code,
    roomId: row.roomId,
    guestName: row.guestName,
    phone: row.phone,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    guests: row.guests,
    nights: row.nights,
    total: row.total,
    payment: row.payment,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export const Actions = {
  getState: defineAction({
    description:
      "Returns the visitor's saved rooms and all bookings (newest first) for the Hotel Mongibello site.",
    request: z.object({}),
    response: z.object({
      savedRoomIds: z.array(z.string()),
      bookings: z.array(bookingShape),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const saved = await db.select().from(schema.savedRooms).orderBy(asc(schema.savedRooms.id));
      const rows = await db.select().from(schema.bookings).orderBy(desc(schema.bookings.id));
      return { savedRoomIds: saved.map((s) => s.roomId), bookings: rows.map(toBooking) };
    },
  }),

  checkAvailability: defineAction({
    description:
      "Checks, for a stay range and party size, how many rooms of each type remain bookable.",
    request: z.object({
      checkIn: z.string().regex(dateRe),
      checkOut: z.string().regex(dateRe),
      guests: z.number().int().min(1).max(10),
    }),
    response: z.object({
      nights: z.number(),
      rooms: z.array(
        z.object({ roomId: z.string(), available: z.number(), fitsGuests: z.boolean() }),
      ),
    }),
    async handler(ctx, args) {
      const nights = nightsBetween(args.checkIn, args.checkOut);
      if (nights < 1) throw new Error("Check-out must be after check-in.");
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.bookings)
        .where(eq(schema.bookings.status, "confirmed"));
      const overlapping = rows.filter(
        (b) => b.checkIn < args.checkOut && args.checkIn < b.checkOut,
      );
      return {
        nights,
        rooms: Object.entries(ROOM_CATALOG).map(([roomId, room]) => ({
          roomId,
          available: Math.max(
            0,
            room.inventory - overlapping.filter((b) => b.roomId === roomId).length,
          ),
          fitsGuests: room.capacity >= args.guests,
        })),
      };
    },
  }),

  createBooking: defineAction({
    description:
      "Creates a confirmed booking for a room after re-checking capacity and availability; returns the booking with its confirmation code.",
    request: z.object({
      roomId: z.string().min(1),
      guestName: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(6).max(20),
      checkIn: z.string().regex(dateRe),
      checkOut: z.string().regex(dateRe),
      guests: z.number().int().min(1).max(10),
      payment: z.enum(["bkash", "nagad", "card", "cash"]),
    }),
    response: z.object({ booking: bookingShape }),
    async handler(ctx, args) {
      const room = ROOM_CATALOG[args.roomId];
      if (!room) throw new Error("Unknown room type.");
      if (args.guests > room.capacity)
        throw new Error("This room sleeps fewer guests than your party.");
      const nights = nightsBetween(args.checkIn, args.checkOut);
      if (nights < 1 || nights > 30) throw new Error("Stay must be between 1 and 30 nights.");
      const today = new Date().toISOString().slice(0, 10);
      if (args.checkIn < today) throw new Error("Check-in cannot be in the past.");
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.bookings)
        .where(eq(schema.bookings.status, "confirmed"));
      const taken = rows.filter(
        (b) =>
          b.roomId === args.roomId && b.checkIn < args.checkOut && args.checkIn < b.checkOut,
      ).length;
      if (taken >= room.inventory)
        throw new Error("No rooms of this type are left for those dates.");
      const code = `MB-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      const [inserted] = await db
        .insert(schema.bookings)
        .values({
          code,
          roomId: args.roomId,
          guestName: args.guestName,
          phone: args.phone,
          checkIn: args.checkIn,
          checkOut: args.checkOut,
          guests: args.guests,
          nights,
          total: nights * room.price,
          payment: args.payment,
          status: "confirmed",
        })
        .returning();
      if (!inserted) throw new Error("Booking could not be saved.");
      ctx.invalidateQueries();
      return { booking: toBooking(inserted) };
    },
  }),

  cancelBooking: defineAction({
    description: "Cancels an existing booking by id, freeing the room for those dates.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.bookings)
        .set({ status: "cancelled" })
        .where(eq(schema.bookings.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  subscribeNewsletter: defineAction({
    description:
      "Subscribes an email address to the Hotel Mongibello newsletter; subscribing the same address twice is a no-op.",
    request: z.object({ email: z.string().trim().email().max(120) }),
    response: z.object({ ok: z.literal(true), already: z.boolean() }),
    async handler(ctx, args): Promise<{ ok: true; already: boolean }> {
      const db = ctx.db<typeof schema>();
      const email = args.email.toLowerCase();
      const existing = await db
        .select()
        .from(schema.subscribers)
        .where(eq(schema.subscribers.email, email));
      if (existing.length > 0) return { ok: true, already: true };
      await db.insert(schema.subscribers).values({ email });
      return { ok: true, already: false };
    },
  }),

  toggleSaved: defineAction({
    description: "Saves or unsaves a room type in the visitor's saved list.",
    request: z.object({ roomId: z.string().min(1) }),
    response: z.object({ saved: z.boolean() }),
    async handler(ctx, args) {
      if (!ROOM_CATALOG[args.roomId]) throw new Error("Unknown room type.");
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.savedRooms)
        .where(eq(schema.savedRooms.roomId, args.roomId));
      if (existing.length > 0) {
        await db.delete(schema.savedRooms).where(eq(schema.savedRooms.roomId, args.roomId));
        ctx.invalidateQueries();
        return { saved: false };
      }
      await db.insert(schema.savedRooms).values({ roomId: args.roomId });
      ctx.invalidateQueries();
      return { saved: true };
    },
  }),
} satisfies ActionsModule;
