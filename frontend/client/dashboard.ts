// ------------------------------------------------------------
// frontend/client/dashboard.ts
// Browser code for dashboard.html.
// The frontend server turns this file into JavaScript at /js/dashboard.js
// ------------------------------------------------------------

import type { ApiResponse, PublicUser, UpdateProfileBody } from "../../shared/types";
import { API_BASE_URL } from "./config";

// Read the user we saved in login.ts after login
// (localStorage.getItem returns a string, or null if nothing is saved)
const saved: string | null = localStorage.getItem("vvUser");
let user: PublicUser | null = saved ? (JSON.parse(saved) as PublicUser) : null;
const shouldCelebrate = localStorage.getItem("vvCelebrateLogin") === "true";
localStorage.removeItem("vvCelebrateLogin");

if (!user) {
  // Nobody is logged in -> go back to the login page
  window.location.href = "index.html";
} else {
  renderUser();
  if (shouldCelebrate) celebrateLogin();
  // The "!" tells TypeScript: "trust me, this element exists in the HTML"
}

function celebrateLogin(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  canvas.className = "confetti-overlay";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  const resizeCanvas = (): void => {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * pixelRatio;
    canvas.height = window.innerHeight * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  const colors = ["#60a5fa", "#f9a8d4", "#a5b4fc", "#fde68a", "#7dd3fc"];
  const pieces = Array.from({ length: 110 }, () => ({
    x: Math.random() * window.innerWidth,
    y: -Math.random() * window.innerHeight * 0.7,
    width: 5 + Math.random() * 6,
    height: 8 + Math.random() * 8,
    speedX: (Math.random() - 0.5) * 3,
    speedY: 2 + Math.random() * 4,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.16,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const startedAt = performance.now();

  const animate = (now: number): void => {
    const progress = Math.min((now - startedAt) / 2800, 1);
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    context.globalAlpha = 1 - progress;

    for (const piece of pieces) {
      piece.x += piece.speedX;
      piece.y += piece.speedY;
      piece.speedY += 0.045;
      piece.rotation += piece.spin;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.rotation);
      context.fillStyle = piece.color;
      context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
      context.restore();
    }

    context.globalAlpha = 1;
    if (progress < 1) {
      window.requestAnimationFrame(animate);
    } else {
      window.removeEventListener("resize", resizeCanvas);
      canvas.remove();
    }
  };

  window.requestAnimationFrame(animate);
}

function renderUser(): void {
  document.getElementById("userName")!.textContent = user!.name;
  document.getElementById("userEmail")!.textContent = user!.email;
  document.getElementById("userDept")!.textContent = user!.dept || "Not set";
}

const editProfileBtn = document.getElementById("editProfileBtn") as HTMLButtonElement;
const profileMenuBtn = document.getElementById("profileMenuBtn") as HTMLButtonElement;
const profileMenu = document.getElementById("profileMenu") as HTMLElement;
const editProfileForm = document.getElementById("editProfileForm") as HTMLFormElement;
const profileName = document.getElementById("profileName") as HTMLInputElement;
const profileEmail = document.getElementById("profileEmail") as HTMLInputElement;
const profileDept = document.getElementById("profileDept") as HTMLInputElement;
const profileMessage = document.getElementById("profileMessage") as HTMLParagraphElement;
const cancelEditBtn = document.getElementById("cancelEditBtn") as HTMLButtonElement;

function resetProfileForm(): void {
  profileName.value = user!.name;
  profileEmail.value = user!.email;
  profileDept.value = user!.dept;
}

function closeProfileMenu(): void {
  profileMenu.classList.add("hidden");
  profileMenuBtn.setAttribute("aria-expanded", "false");
}

profileMenuBtn.addEventListener("click", () => {
  const isExpanded = profileMenuBtn.getAttribute("aria-expanded") === "true";
  profileMenu.classList.toggle("hidden", isExpanded);
  profileMenuBtn.setAttribute("aria-expanded", String(!isExpanded));
});

document.addEventListener("click", (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof Element) || !target.closest(".profile-menu")) {
    closeProfileMenu();
  }
});

editProfileBtn.addEventListener("click", () => {
  closeProfileMenu();
  resetProfileForm();
  profileMessage.textContent = "";
  profileMessage.className = "";
  editProfileForm.classList.remove("hidden");
  profileName.focus();
});

cancelEditBtn.addEventListener("click", () => {
  editProfileForm.reset();
  editProfileForm.classList.add("hidden");
  profileMessage.textContent = "";
  profileMessage.className = "";
});

editProfileForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  profileMessage.textContent = "";
  profileMessage.className = "";

  const data: UpdateProfileBody = {
    name: profileName.value,
    email: profileEmail.value,
    dept: profileDept.value,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(user!.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = (await response.json()) as ApiResponse;
    if (!response.ok) {
      profileMessage.textContent = result.message;
      profileMessage.className = "error";
      return;
    }
    if (!result.user) {
      throw new Error("The server did not return the updated profile.");
    }

    user = result.user;
    localStorage.setItem("vvUser", JSON.stringify(user));
    renderUser();
    editProfileForm.classList.add("hidden");
  } catch {
    profileMessage.textContent = "Cannot update your profile. Please try again.";
    profileMessage.className = "error";
  }
});

const deleteForm = document.getElementById("deleteForm") as HTMLFormElement;
const deletePassword = document.getElementById("deletePassword") as HTMLInputElement;
const deleteMessage = document.getElementById("deleteMessage") as HTMLParagraphElement;
const deleteBtn = document.getElementById("deleteBtn") as HTMLButtonElement;
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn") as HTMLButtonElement;

deleteBtn.addEventListener("click", () => {
  closeProfileMenu();
  if (!window.confirm("Are you sure you want to permanently delete your account?")) return;
  deleteForm.hidden = false;
  deletePassword.focus();
});

cancelDeleteBtn.addEventListener("click", () => {
  deleteForm.reset();
  deleteForm.hidden = true;
  deleteMessage.textContent = "";
  deleteMessage.className = "";
});

deleteForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  deleteMessage.textContent = "";
  deleteMessage.className = "";

  try {
    const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(user!.id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword.value }),
    });
    const result = (await response.json()) as { message: string };
    if (!response.ok) {
      deleteMessage.textContent = result.message;
      deleteMessage.className = "error";
      return;
    }

    localStorage.removeItem("vvUser");
    window.location.href = "index.html";
  } catch {
    deleteMessage.textContent = "Cannot reach the server. Is it running?";
    deleteMessage.className = "error";
  }
});

// Logout = forget the user and go back to the login page
document.getElementById("logoutBtn")!.addEventListener("click", () => {
  localStorage.removeItem("vvUser");
  window.location.href = "index.html";
});
