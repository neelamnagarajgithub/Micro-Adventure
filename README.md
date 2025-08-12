# MicroAdventure – Location‑based Micro Adventure Planner

Plan, optimize, and navigate milestone‑based walking (micro) adventures with real‑time progress tracking, background location, timeline ETAs, and shareable routes.

---

## 1. Quick Start

```bash
# 1. Install deps
npm install

# 2. (Recommended) Create an env file for API keys
cp .env.example .env        # then edit

# 3. Start dev
npx expo start

# 4. Open on device / emulator / web per Expo CLI
```

Minimum Node: (LTS recommended). Expo SDK: per `package.json`.

---

## 2. API Keys (Location Search)

The app uses LocationIQ for geocoding/place search.

1. Create a (free) account at https://locationiq.com/
2. Obtain your API key.
3. Add to an env file:

```
# .env
EXPO_PUBLIC_LOCATIONIQ_KEY=pk.xxxxxxxxxxxxxxxxxxxxxxxxx
```

4. Expose via Expo (public key prefix is required).  
5. Replace the hardcoded key in [`components/MilestoneSearch.tsx`](components/MilestoneSearch.tsx) with:

```ts
const API_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_KEY!;
```

6. Restart dev server after adding env file.

> NOTE: Current code has the key inline for demonstration; move it to env before production.

---

## 3. Scripts

| Command | Purpose |
| ------- | ------- |
| `npm start` | Start Metro / dev server (interactive) |
| `npm run android` / `ios` / `web` | Platform shortcuts |
| `npm run lint` | Lint sources |
| `npm run reset-project` | Clears to a blank template (use with caution) |

---

## 4. Core Libraries

From [`package.json`](package.json):

- React / React Native / Expo
- Navigation: `expo-router`, `@react-navigation/*`
- State: `zustand`
- Storage: `@react-native-async-storage/async-storage`
- Location & Background: `expo-location`, `expo-task-manager` (used in [`hooks/useBackgroundTracking.ts`](hooks/useBackgroundTracking.ts))
- Notifications: `expo-notifications`
- UI / Effects: `expo-blur`, `expo-haptics`, `react-native-reanimated`
- Maps: MapLibre GL JS loaded inside a `WebView` (see [`components/RouteMap.tsx`](components/RouteMap.tsx))
- Misc: `react-native-webview`, `expo-image`

---

## 5. Architecture Overview

| Layer | File(s) | Notes |
| ----- | ------- | ----- |
| Data Models & Store | [`store/routeStore.ts`](store/routeStore.ts) | Central Zustand store: milestones, optimization, saved routes, alternatives, templates, persistence |
| Route Optimization | [`utils/routeOptimization.ts`](utils/routeOptimization.ts), [`utils/distance.ts`](utils/distance.ts) | Nearest Neighbor + 2‑opt refinement heuristics (distance = haversine) |
| View Composition / Tabs | [`app/(tabs)/_layout.tsx`](app/(tabs)/_layout.tsx) | Tab definitions: Plan (index), Adventure, Routes, Settings |
| Planning UI | [`app/(tabs)/index.tsx`](app/(tabs)/index.tsx), [`components/MilestoneSearch.tsx`](components/MilestoneSearch.tsx), [`components/MilestoneList.tsx`](components/MilestoneList.tsx) | Drawer‑style bottom sheet planner over full map |
| Live Adventure | [`app/(tabs)/adventure.tsx`](app/(tabs)/adventure.tsx) | Map + timeline + tracking controls |
| Saved / Shared Routes | [`app/(tabs)/routes.tsx`](app/(tabs)/routes.tsx) | Reuse, import/export (base64), filter |
| Map Rendering | [`components/RouteMap.tsx`](components/RouteMap.tsx) | WebView injects MapLibre GL JS, dynamic markers & polylines |
| Timeline & ETAs | [`components/Timeline.tsx`](components/Timeline.tsx), ETA calc in [`utils/time.ts`](utils/time.ts) | Horizontal progress & arrival estimates |
| Tracking (FG / BG) | [`hooks/useLocationTracking.ts`](hooks/useLocationTracking.ts), [`hooks/useBackgroundTracking.ts`](hooks/useBackgroundTracking.ts) | Geofence (radius ~80–90m), auto completion |
| Notifications | [`utils/notifications.ts`](utils/notifications.ts) | Arrival / next / completion |
| Theming | [`constants/Colors.ts`](constants/Colors.ts), themed wrappers | Auto dark/light via system |

State Persistence: AsyncStorage snapshot of `milestones`, `optimized`, `savedRoutes`, `templates`.

Export / Import: Base64 encoded JSON (versioned) via store (`exportRoute()` / `importRoute()` in [`store/routeStore.ts`](store/routeStore.ts)).

---

## 6. Data Flow

1. User searches place (LocationIQ) → calls `addMilestone` in store.
2. User optimizes → `optimizeRoute()` creates ordered path + segments; store sets `currentMilestoneId`.
3. Tracking (foreground/background):
   - Location updates → proximity check → auto `markCompleted`.
   - Store updates propagate to UI (map, timeline).
4. User can save snapshot (`saveCurrent`) or export code.
5. Routes reused or imported reconstruct milestones.

---

## 7. Key Design Decisions

- Zustand over Redux: lightweight and direct store access inside background task (`useRouteStore.getState()`).
- Heuristic TSP: NN + 2‑opt chosen for O(n²) + refinement; acceptable for ≤10 milestones.
- MapLibre via `WebView` instead of native module: avoids native linking complexity while enabling full MapLibre styling. Could be swapped to `react-native-maplibre-gl` later.
- Separation Plan vs Adventure screens: reduces UI density during live navigation.
- Progressive polylines: completed vs remaining segments styled separately.
- Background task minimal logic to reduce wake time (delegates to store + pure functions).

---

## 8. Screens / Features

1. Plan (Index Tab)
   - Search & add milestones (3–10)
   - Set durations (15–120m)
   - Optimize route & view stats
   - Generate alternatives, export/share code, save route
   - Bottom sheet over full map

2. Adventure
   - Enlarged map (≥60% viewport)
   - Live timeline & progress
   - Start/stop tracking (FG+BG)
   - Auto milestone completion + notifications

3. Routes
   - Saved routes list (active/completed)
   - Import via code
   - Reuse snapshot

4. Settings
   - Toggles placeholder (notifications, background tracking future enhancements)

---

## 9. Example Milestone Object

```ts
{
  id: string;
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  estimatedDuration: number; 
  order: number;
  completed: boolean;
  manuallySelectedStart?: boolean;
}
```

---

## 10. Sharing / Import Format

Base64(JSON({
  v: 1,
  ms: [
    { id, n: name, a: address, c: { latitude, longitude }, d: estimatedDuration, s: startFlag }
  ]
}))

Decode & load via `importRoute(code)` (see [`store/routeStore.ts`](store/routeStore.ts)).

---

## 11. Styling / Theming

- Central palette in [`constants/Colors.ts`](constants/Colors.ts)
- Themed wrappers: [`components/ThemedText.tsx`](components/ThemedText.tsx), [`components/ThemedView.tsx`](components/ThemedView.tsx)
- Dark/light auto from system (see `useColorScheme`)

---

## 12. Extensibility Ideas

| Future Feature | Outline |
| -------------- | ------- |
| Turn-by-turn / true routing | Integrate OSRM / MapLibre Directions for path polyline (instead of straight lines) |
| Offline caching | Persist geocode & tiles via custom endpoint / offline pack |
| Multi-user share | Backend for collaborative route editing |
| Elevation / difficulty | External elevation API + scoring |
| Privacy zones | Mask precise coordinates when exporting |

---

## 13. Known Limitations / Assumptions

- Straight-line (great‑circle) distances; no road network validation.
- No debounce on search beyond 3‑char guard (could add 300ms delay).
- API key currently inline (must externalize before release).
- No conflict resolution for simultaneous background + foreground completion events (low risk).
- Background tracking configured with moderate accuracy; not optimized for ultra low battery usage.
- WebView Map approach limits native gesture performance vs native map component.
- No authentication / remote persistence.
- Import format not cryptographically signed (trust boundary assumption).
- Alternatives generation is heuristic (random shuffles + optimization) not guaranteed distinct.

---

## 14. Security / Privacy Notes

- Location stored only locally (AsyncStorage); not transmitted externally.
- Exported route codes may contain precise coordinates—share carefully.
- Background service notification (Android) clarifies continuous tracking.

---

## 15. Testing Suggestions

| Area | Approach |
| ---- | -------- |
| Optimization correctness | Snapshot tests on small milestone sets |
| Proximity completion | Simulate location points around radius boundary |
| Import/Export | Round‑trip encode/decode assertions |
| Background task | Mock TaskManager + injected positions |
| Performance | Measure optimize time for 10 milestones (< few ms expected) |

---

## 16. Screenshots (Placeholders)

Add images into `assets/images/` and reference:

```
![Plan Screen](assets/images/screenshot-plan.png)
![Adventure Live](assets/images/screenshot-adventure.png)
![Routes List](assets/images/screenshot-routes.png)
```

---

## 17. File Map (Key)

- Tabs Layout: [`app/(tabs)/_layout.tsx`](app/(tabs)/_layout.tsx)
- Planner Screen: [`app/(tabs)/index.tsx`](app/(tabs)/index.tsx)
- Adventure Screen: [`app/(tabs)/adventure.tsx`](app/(tabs)/adventure.tsx)
- Routes Screen: [`app/(tabs)/routes.tsx`](app/(tabs)/routes.tsx)
- Settings Screen: [`app/(tabs)/settings.tsx`](app/(tabs)/settings.tsx)
- Store: [`store/routeStore.ts`](store/routeStore.ts)
- Optimization: [`utils/routeOptimization.ts`](utils/routeOptimization.ts)
- Distance Math: [`utils/distance.ts`](utils/distance.ts)
- Map: [`components/RouteMap.tsx`](components/RouteMap.tsx)
- Timeline: [`components/Timeline.tsx`](components/Timeline.tsx)
- Tracking Hooks: [`hooks/useLocationTracking.ts`](hooks/useLocationTracking.ts), [`hooks/useBackgroundTracking.ts`](hooks/useBackgroundTracking.ts)
- Notifications: [`utils/notifications.ts`](utils/notifications.ts)

---

## 18. Deployment Notes

For production:
1. Externalize API keys (env).
2. Replace demo MapLibre style with custom style or self-host.
3. Audit permissions (iOS `Info.plist` / Android `AndroidManifest` via app config).
4. Enable minification & hermes (Expo defaults).
5. Optional: move WebView map to native map if performance required.

---

## 19. License

Add a LICENSE file (MIT or preferred) if distributing.

---

