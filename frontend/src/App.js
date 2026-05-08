import React from "react";
import { Routes, Route, Navigate, BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider, ProtectedRoute } from "./lib/auth";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Docs from "./pages/Docs";
import Status from "./pages/Status";
import AppShell from "./components/AppShell";
import Dashboard from "./pages/app/Dashboard";
import Keys from "./pages/app/Keys";
import Playground from "./pages/app/Playground";
import Jobs from "./pages/app/Jobs";
import Usage from "./pages/app/Usage";
import Webhooks from "./pages/app/Webhooks";
import Settings from "./pages/app/Settings";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#0c0c0e",
              color: "#FAFAFA",
              border: "1px solid #27272A",
              borderRadius: "0",
              fontFamily: "JetBrains Mono, monospace",
              fontSize: "12px",
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/docs/:apiId" element={<Docs />} />
          <Route path="/status" element={<Status />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="keys" element={<Keys />} />
            <Route path="playground" element={<Navigate to="/app/playground/bg-remove" replace />} />
            <Route path="playground/:apiId" element={<Playground />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="usage" element={<Usage />} />
            <Route path="webhooks" element={<Webhooks />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
