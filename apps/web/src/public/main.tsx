import { createRoot } from "react-dom/client";
import { getCouples } from "../data/api.ts";

// A bare page that proves the data arrives. The frontend-ui plan replaces this file.
const root = document.getElementById("root");
if (root) {
  const page = createRoot(root);
  getCouples().then(
    (couples) => page.render(couples.map((couple) => couple.title).join(", ")),
    () => page.render("Just Merged"),
  );
}
