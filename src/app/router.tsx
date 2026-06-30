import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { BattleScreen } from "../routes/BattleScreen";

const rootRoute = createRootRoute({ component: Outlet });

const battleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: BattleScreen,
});

const routeTree = rootRoute.addChildren([battleRoute]);

export const router = createRouter({ routeTree, defaultPreload: "intent" });

// Register the router instance for end-to-end type-safe navigation.
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
