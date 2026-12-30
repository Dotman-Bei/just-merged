import { createRoot } from "react-dom/client";
import { getWaiting } from "../data/api.ts";

// A bare page that proves the data arrives. The frontend-ui plan replaces this file.
const root = document.getElementById("root");
if (root) {
  const page = createRoot(root);
  getWaiting().then(
    ({ waiting }) => page.render(`Waiting: ${waiting.map((couple) => couple.title).join(", ") || "nobody"}`),
    () => page.render("Just Merged"),
  );
}
