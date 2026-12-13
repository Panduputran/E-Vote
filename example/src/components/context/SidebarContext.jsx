/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';

const SidebarContext = createContext({
  isSidebarBlocked: false,
  setIsSidebarBlocked: () => {},
  isLeftCollapsed: false,
  toggleLeftSidebar: () => {},
  setIsLeftCollapsed: () => {},
  isRightOpen: false,
  toggleRightSidebar: () => {},
  setIsRightOpen: () => {},
});

export function SidebarProvider({ children }) {
  const [isSidebarBlocked, setIsSidebarBlocked] = useState(false);

  // Left Sidebar Collapse state (Desktop icon-only mode)
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebar:collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Right Sidebar (Contextual Activity & Notification Panel) state
  const [isRightOpen, setIsRightOpen] = useState(() => {
    try {
      const stored = localStorage.getItem('activity_panel:open');
      return stored !== null ? stored === 'true' : false; // Default tertutup agar layout utama lega
    } catch {
      return false;
    }
  });

  // Simpan state Left Sidebar ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sidebar:collapsed', isLeftCollapsed ? 'true' : 'false');
    } catch {
      // Abaikan jika storage terbatas
    }
  }, [isLeftCollapsed]);

  // Simpan state Right Activity Panel ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem('activity_panel:open', isRightOpen ? 'true' : 'false');
    } catch {
      // Abaikan jika storage terbatas
    }
  }, [isRightOpen]);

  const toggleLeftSidebar = () => setIsLeftCollapsed((prev) => !prev);
  const toggleRightSidebar = () => setIsRightOpen((prev) => !prev);

  return (
    <SidebarContext.Provider
      value={{
        isSidebarBlocked,
        setIsSidebarBlocked,
        isLeftCollapsed,
        toggleLeftSidebar,
        setIsLeftCollapsed,
        isRightOpen,
        toggleRightSidebar,
        setIsRightOpen,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  return useContext(SidebarContext);
}
