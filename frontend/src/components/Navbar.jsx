import React, { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { NavLink } from "react-router-dom";

const Navbar = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [open, setOpen] = useState(false);

  return (
    <div className="flex p-2 justify-between md:justify-evenly items-center">
      <div className="flex items-center gap-2">
        <img src="/logo.svg" alt="Logo" />
        <h2 className="font-semibold">APK Store</h2>
      </div>

      {/* Desktop Navbar */}
      <div className="hidden md:flex items-center gap-2">
        <NavLink
          to="/publish"
          className="bg-primary font-medium text-xs text-canvas px-3 py-2 rounded-md cursor-pointer flex items-center justify-center"
        >
          <p>Publish APK</p>
        </NavLink>

        <NavLink
          to="/dashboard"
          className="flex items-center gap-2 font-medium text-primary px-2 py-1 cursor-pointer"
        >
          <img
            src={user?.avatarUrl}
            alt="Profile"
            className="w-8 h-8 rounded-full"
          />
          <p>{user?.displayName}</p>
        </NavLink>

        <div
          onClick={logout}
          className="font-medium text-xs text-primary px-3 py-2 rounded-lg cursor-pointer border-2 border-subtle flex items-center justify-center"
        >
          <p>Sign Out</p>
        </div>
      </div>

      {/* Mobile Navbar */}
      <div className="relative md:hidden">
        <img
          src={user?.avatarUrl}
          alt="Profile"
          onClick={() => setOpen(!open)}
          className="w-8 h-8 rounded-full cursor-pointer object-cover"
        />

        {open && (
          <div className="absolute right-0 top-11 w-40 bg-canvas border border-subtle rounded-md shadow-lg p-2 z-50">
            <NavLink
              to="/dashboard"
              className="text-sm font-medium text-primary px-2 py-2"
            >
              {user?.displayName}
            </NavLink>

            <div className="border-t border-subtle my-1" />

            <NavLink
              to="/publish"
              className="text-sm text-secondary px-2 py-2 cursor-pointer"
            >
              Publish APK
            </NavLink>

            <div
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="text-sm text-primary px-2 py-2 cursor-pointer"
            >
              Sign Out
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;
