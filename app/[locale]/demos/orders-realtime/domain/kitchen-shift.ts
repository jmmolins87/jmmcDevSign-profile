import type { MockOrder } from "./order-types";

type TicketClock = { status: MockOrder["status"]; since: number; entered: number };

export const KITCHEN_TICK_MS = 4_000;
const KITCHEN_STATIONS = 5;

export function createKitchenShift() {
  let tick = 0;
  let nextArrival = 1;
  let arrivals = 0;
  const clocks = new Map<string, TicketClock>();

  return {
    plan(orders: readonly MockOrder[], rush: boolean) {
      tick += 1;
      const active = orders.filter((order) => order.id.startsWith("SIM-") && order.status !== "archived");
      const activeIds = new Set(active.map((order) => order.id));
      for (const id of clocks.keys()) if (!activeIds.has(id)) clocks.delete(id);

      let stations = orders.filter((order) => order.status === "cooking").length;
      const changes: { id: string; target: "cooking" | "ready" | "pickup" }[] = [];
      for (const order of [...active].reverse()) {
        const previous = clocks.get(order.id);
        const clock = previous?.status === order.status
          ? previous : { status: order.status, since: tick, entered: previous?.entered ?? tick - 1 };
        clocks.set(order.id, clock);
        const waited = tick - clock.since;
        const portions = order.items.reduce((sum, item) => sum + item.quantity, 0);
        if (order.status === "cooking" && waited >= 3 + Math.floor(portions / 3)) {
          changes.push({ id: order.id, target: "ready" });
          stations -= 1;
        } else if (order.status === "new" && waited >= 1 && stations < KITCHEN_STATIONS) {
          changes.push({ id: order.id, target: "cooking" });
          stations += 1;
        } else if ((order.status === "ready" && waited >= (order.serviceType === "takeaway" ? 2 : 1))
          || (order.status === "delivered" && waited >= 3)) {
          changes.push({ id: order.id, target: "pickup" });
        }
      }
      const acceptOrder = tick >= nextArrival && active.length < 12;
      if (acceptOrder) {
        nextArrival = tick + (rush ? 1 : [2, 3, 2][arrivals % 3]);
        arrivals += 1;
      }
      const minutesByOrder = Object.fromEntries([...clocks].map(([id, clock]) => [id, tick - clock.entered]));
      return { acceptOrder, changes, minutesByOrder };
    },
  };
}
