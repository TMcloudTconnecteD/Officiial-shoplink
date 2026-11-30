// src/redux/features/auth/authSlice.js
import { createSlice } from "@reduxjs/toolkit";

const readKnownAccounts = () => {
  const savedAccounts = localStorage.getItem("shoplinkAccounts");
  if (!savedAccounts) return [];

  try {
    const accounts = JSON.parse(savedAccounts);
    return Array.isArray(accounts)
      ? accounts
        .filter((account) => account && typeof account.id === "string" && typeof account.email === "string")
        .slice(-3)
      : [];
  } catch (error) {
    console.warn("Saved account list could not be read:", error);
    return [];
  }
};

const initialState = {
  userInfo: localStorage.getItem("userInfo")
    ? JSON.parse(localStorage.getItem("userInfo"))
    : null,
  token: localStorage.getItem("token") || null,
  knownAccounts: readKnownAccounts(),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const payload = action.payload || {};
      state.userInfo = payload;
      state.token = payload.token || localStorage.getItem("token") || null;

      localStorage.setItem("userInfo", JSON.stringify(payload));
      if (state.token) localStorage.setItem("token", state.token);

      const expirationTime = new Date().getTime() + 30 * 24 * 60 * 60 * 1000;
      localStorage.setItem("expirationTime", expirationTime.toString());

      // Save the currently active user id so slices can pick the right storage key
      if (payload && (payload._id || payload.id)) {
        const uid = payload._id || payload.id;
        localStorage.setItem("currentUserId", uid);
        const account = {
          id: String(uid),
          email: String(payload.email || ""),
          username: String(payload.username || payload.email || "ShopLink account"),
        };
        if (account.email) {
          state.knownAccounts = [
            ...state.knownAccounts.filter((saved) => saved.id !== account.id && saved.email !== account.email),
            account,
          ].slice(-3);
          localStorage.setItem("shoplinkAccounts", JSON.stringify(state.knownAccounts));
        }
      } else {
        localStorage.removeItem("currentUserId");
      }
    },

    forgetAccount: (state, action) => {
      state.knownAccounts = state.knownAccounts.filter((account) => account.id !== action.payload);
      localStorage.setItem("shoplinkAccounts", JSON.stringify(state.knownAccounts));
    },

    logout: (state, action) => {
      // Attempt to remove only the current user's persisted cart/favorites
      const curUserId = localStorage.getItem("currentUserId");
      if (curUserId && !action.payload?.preserveAccountData) {
        try {
          localStorage.removeItem(`cart_${curUserId}`);
          localStorage.removeItem(`favorites_${curUserId}`);
        } catch (error) {
          console.warn("Could not clear persisted cart and favorites for the signed-out account:", error);
        }
      }

      state.userInfo = null;
      state.token = null;

      // Remove auth-related items
      localStorage.removeItem("userInfo");
      localStorage.removeItem("token");
      localStorage.removeItem("expirationTime");
      localStorage.removeItem("currentUserId");
    },
  },
});

export const { setCredentials, forgetAccount, logout } = authSlice.actions;
export default authSlice.reducer;
