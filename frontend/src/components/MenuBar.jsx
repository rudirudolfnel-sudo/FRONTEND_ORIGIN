import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const MENUS = [
  {
    label: "File",
    items: [
      { label: "New File", cmd: "file.new", shortcut: "Ctrl+N" },
      { label: "New Window", cmd: "file.new-window", shortcut: "Ctrl+Shift+N" },
      { type: "separator" },
      { label: "Open File…", cmd: "file.open", shortcut: "Ctrl+O" },
      {
        label: "Open Workspace…",
        cmd: "file.open-workspace",
        shortcut: "Ctrl+Shift+O",
      },
      { label: "Open Recent", cmd: "file.open-recent", shortcut: "Ctrl+R" },
      { type: "separator" },
      { label: "Save", cmd: "file.save", shortcut: "Ctrl+S" },
      { label: "Save As…", cmd: "file.save-as", shortcut: "Ctrl+Shift+S" },
      { label: "Save All", cmd: "file.save-all", shortcut: "Ctrl+K S" },
      { label: "Auto Save", cmd: "file.toggle-autosave", shortcut: "" },
      { type: "separator" },
      { label: "Close Tab", cmd: "file.close-tab", shortcut: "Ctrl+W" },
      { label: "Close Workspace", cmd: "file.close-workspace", shortcut: "" },
      { type: "separator" },
      { label: "Preferences…", cmd: "file.preferences", shortcut: "Ctrl+," },
    ],
  },
  {
    label: "Edit",
    items: [
      { label: "Undo", cmd: "edit.undo", shortcut: "Ctrl+Z" },
      { label: "Redo", cmd: "edit.redo", shortcut: "Ctrl+Y" },
      { type: "separator" },
      { label: "Cut", cmd: "edit.cut", shortcut: "Ctrl+X" },
      { label: "Copy", cmd: "edit.copy", shortcut: "Ctrl+C" },
      { label: "Paste", cmd: "edit.paste", shortcut: "Ctrl+V" },
      { type: "separator" },
      { label: "Find", cmd: "edit.find", shortcut: "Ctrl+F" },
      { label: "Replace", cmd: "edit.replace", shortcut: "Ctrl+H" },
      {
        label: "Find in Files",
        cmd: "edit.find-in-files",
        shortcut: "Ctrl+Shift+F",
      },
      { type: "separator" },
      { label: "AI Inline Edit", cmd: "edit.ai-inline", shortcut: "Ctrl+K" },
      {
        label: "Toggle Line Comment",
        cmd: "edit.toggle-comment",
        shortcut: "Ctrl+/",
      },
      {
        label: "Toggle Block Comment",
        cmd: "edit.toggle-block-comment",
        shortcut: "Shift+Alt+A",
      },
      {
        label: "Format Document",
        cmd: "edit.format-document",
        shortcut: "Shift+Alt+F",
      },
    ],
  },
  {
    label: "Selection",
    items: [
      { label: "Select All", cmd: "selection.select-all", shortcut: "Ctrl+A" },
      {
        label: "Expand Selection",
        cmd: "selection.expand",
        shortcut: "Shift+Alt+→",
      },
      {
        label: "Shrink Selection",
        cmd: "selection.shrink",
        shortcut: "Shift+Alt+←",
      },
      { type: "separator" },
      {
        label: "Add Cursor Above",
        cmd: "selection.add-cursor-above",
        shortcut: "Ctrl+Alt+↑",
      },
      {
        label: "Add Cursor Below",
        cmd: "selection.add-cursor-below",
        shortcut: "Ctrl+Alt+↓",
      },
      {
        label: "Add Cursors to Line Ends",
        cmd: "selection.add-cursor-line-ends",
        shortcut: "Shift+Alt+I",
      },
      {
        label: "Add Next Occurrence",
        cmd: "selection.add-next-occurrence",
        shortcut: "Ctrl+D",
      },
      { type: "separator" },
      {
        label: "Column Selection Mode",
        cmd: "selection.column-mode",
        shortcut: "Ctrl+Shift+Alt+→",
      },
      {
        label: "Switch to Ctrl+Click for Multi-Cursor",
        cmd: "selection.switch-multicursor",
        shortcut: "",
      },
    ],
  },
  {
    label: "View",
    items: [
      {
        label: "Command Palette…",
        cmd: "view.command-palette",
        shortcut: "Ctrl+Shift+P",
      },
      { label: "Open View…", cmd: "view.open-view", shortcut: "" },
      { type: "separator" },
      { label: "Explorer", cmd: "view.explorer", shortcut: "Ctrl+Shift+E" },
      { label: "Search", cmd: "view.search", shortcut: "Ctrl+Shift+F" },
      { label: "Source Control", cmd: "view.git", shortcut: "Ctrl+Shift+G" },
      { label: "Run & Debug", cmd: "view.run-debug", shortcut: "Ctrl+Shift+D" },
      { label: "Extensions", cmd: "view.extensions", shortcut: "Ctrl+Shift+X" },
      { label: "AI Context Manager", cmd: "view.ai-context", shortcut: "" },
      { label: "Agent Command Center", cmd: "view.agent", shortcut: "" },
      { type: "separator" },
      { label: "Terminal", cmd: "view.terminal", shortcut: "Ctrl+`" },
      { label: "Problems", cmd: "view.problems", shortcut: "Ctrl+Shift+M" },
      { label: "Output", cmd: "view.output", shortcut: "" },
      { label: "Debug Console", cmd: "view.debug-console", shortcut: "" },
      { type: "separator" },
      {
        label: "AI Assistant Panel",
        cmd: "view.ai-panel",
        shortcut: "Ctrl+Shift+A",
      },
      { type: "separator" },
      {
        label: "Toggle Sidebar",
        cmd: "view.toggle-sidebar",
        shortcut: "Ctrl+B",
      },
      {
        label: "Toggle Status Bar",
        cmd: "view.toggle-status-bar",
        shortcut: "",
      },
      { label: "Zen Mode", cmd: "view.zen-mode", shortcut: "Ctrl+K Z" },
      { label: "Full Screen", cmd: "view.full-screen", shortcut: "F11" },
      { type: "separator" },
      {
        label: "Split Editor Up",
        cmd: "view.split-up",
        shortcut: "Ctrl+K Ctrl+↑",
      },
      {
        label: "Split Editor Down",
        cmd: "view.split-down",
        shortcut: "Ctrl+K Ctrl+↓",
      },
      {
        label: "Split Editor Left",
        cmd: "view.split-left",
        shortcut: "Ctrl+K Ctrl+←",
      },
      {
        label: "Split Editor Right",
        cmd: "view.split-right",
        shortcut: "Ctrl+\\",
      },
      { type: "separator" },
      { label: "Zoom In", cmd: "view.zoom-in", shortcut: "Ctrl++" },
      { label: "Zoom Out", cmd: "view.zoom-out", shortcut: "Ctrl+-" },
      { label: "Reset Zoom", cmd: "view.zoom-reset", shortcut: "Ctrl+0" },
    ],
  },
  {
    label: "Go",
    items: [
      { label: "Back", cmd: "go.back", shortcut: "Alt+←" },
      { label: "Forward", cmd: "go.forward", shortcut: "Alt+→" },
      { type: "separator" },
      { label: "Go to File…", cmd: "go.to-file", shortcut: "Ctrl+P" },
      {
        label: "Go to Symbol in Workspace…",
        cmd: "go.to-symbol",
        shortcut: "Ctrl+T",
      },
      { label: "Go to Line…", cmd: "go.to-line", shortcut: "Ctrl+G" },
      { type: "separator" },
      { label: "Go to Definition", cmd: "go.to-definition", shortcut: "F12" },
      {
        label: "Go to References",
        cmd: "go.to-references",
        shortcut: "Shift+F12",
      },
      { label: "Go to Type Definition", cmd: "go.to-type-def", shortcut: "" },
      { type: "separator" },
      { label: "Next Problem", cmd: "go.next-problem", shortcut: "F8" },
      {
        label: "Previous Problem",
        cmd: "go.prev-problem",
        shortcut: "Shift+F8",
      },
    ],
  },
  {
    label: "Run",
    items: [
      { label: "Start Debugging", cmd: "run.start-debug", shortcut: "F5" },
      {
        label: "Run Without Debugging",
        cmd: "run.run-file",
        shortcut: "Ctrl+F5",
      },
      { label: "Stop", cmd: "run.stop", shortcut: "Shift+F5" },
      { label: "Restart", cmd: "run.restart", shortcut: "Ctrl+Shift+F5" },
      { type: "separator" },
      { label: "Step Over", cmd: "run.step-over", shortcut: "F10" },
      { label: "Step Into", cmd: "run.step-into", shortcut: "F11" },
      { label: "Step Out", cmd: "run.step-out", shortcut: "Shift+F11" },
      { type: "separator" },
      { label: "Add Breakpoint", cmd: "run.add-breakpoint", shortcut: "F9" },
      { label: "Add Configuration…", cmd: "run.add-config", shortcut: "" },
      { label: "Open launch.json", cmd: "run.open-launch-json", shortcut: "" },
    ],
  },
  {
    label: "Agent / AI",
    items: [
      {
        label: "Open AI Chat",
        cmd: "agent.open-chat",
        shortcut: "Ctrl+Shift+A",
      },
      { label: "Inline AI Edit", cmd: "agent.inline-edit", shortcut: "Ctrl+K" },
      { type: "separator" },
      { label: "Create New Agent Task", cmd: "agent.new-task", shortcut: "" },
      {
        label: "View Agent Execution Plan",
        cmd: "agent.view-plan",
        shortcut: "",
      },
      { label: "Stop Active Agent", cmd: "agent.stop", shortcut: "Escape" },
      { type: "separator" },
      {
        label: "Manage Context Files",
        cmd: "agent.manage-context",
        shortcut: "",
      },
      { label: "View Token Usage", cmd: "agent.token-usage", shortcut: "" },
      { type: "separator" },
      {
        label: "Smart Mode (Plan → Code → Review)",
        cmd: "agent.smart-mode",
        shortcut: "",
      },
      { label: "Compare Models", cmd: "agent.compare-mode", shortcut: "" },
      {
        label: "Apply AI Changes to File",
        cmd: "agent.apply-changes",
        shortcut: "Ctrl+Shift+Enter",
      },
    ],
  },
  {
    label: "Terminal",
    items: [
      { label: "New Terminal", cmd: "terminal.new", shortcut: "Ctrl+`" },
      {
        label: "Split Terminal",
        cmd: "terminal.split",
        shortcut: "Ctrl+Shift+5",
      },
      { label: "Kill Terminal", cmd: "terminal.kill", shortcut: "" },
      { label: "Clear Terminal", cmd: "terminal.clear", shortcut: "" },
      { type: "separator" },
      {
        label: "Run Task…",
        cmd: "terminal.run-task",
        shortcut: "Ctrl+Shift+B",
      },
      {
        label: "Configure Default Build Task",
        cmd: "terminal.configure-task",
        shortcut: "",
      },
      {
        label: "Run Active File",
        cmd: "terminal.run-active-file",
        shortcut: "",
      },
    ],
  },
  {
    label: "Help",
    items: [
      { label: "Documentation", cmd: "help.documentation", shortcut: "" },
      {
        label: "Keyboard Shortcuts",
        cmd: "help.keyboard-shortcuts",
        shortcut: "Ctrl+K Ctrl+S",
      },
      { label: "Release Notes", cmd: "help.release-notes", shortcut: "" },
      { type: "separator" },
      { label: "Report Issue…", cmd: "help.report-issue", shortcut: "" },
      { label: "Join Community", cmd: "help.community", shortcut: "" },
      { type: "separator" },
      { label: "About Devante IDE", cmd: "help.about", shortcut: "" },
    ],
  },
];

const dropdownVariants = {
  hidden: { opacity: 0, y: -4, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.12, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.97,
    transition: { duration: 0.08, ease: "easeIn" },
  },
};

/** A single dropdown menu item with grid-based label+shortcut alignment. */
function MenuItem({ item, theme, onItemClick }) {
  const [hovered, setHovered] = useState(false);

  if (item.type === "separator") {
    return null; // rendered by the parent map
  }

  return (
    <button
      onClick={(e) => onItemClick(e, item.cmd)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        alignItems: "center",
        columnGap: "16px",
        width: "calc(100% - 8px)",
        margin: "0 4px",
        height: "26px",
        padding: "0 8px",
        borderRadius: "4px",
        border: "none",
        cursor: "default",
        textAlign: "left",
        background: hovered ? theme.hover : "transparent",
        color: theme.text,
        fontSize: "12px",
        transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)",
        transform: hovered ? "translateX(2px)" : "translateX(0)",
      }}
    >
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {item.label}
      </span>
      <span
        style={{
          fontFamily: "monospace",
          fontSize: "10px",
          color: theme.textFaint || theme.textMuted,
          opacity: 0.7,
          whiteSpace: "nowrap",
          textAlign: "right",
          flexShrink: 0,
        }}
      >
        {item.shortcut || ""}
      </span>
    </button>
  );
}

/** The trigger button for a menu label in the bar. */
function MenuTrigger({ label, isOpen, theme, onClick, onMouseEnter }) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      style={{
        height: "100%",
        padding: "0 10px",
        fontSize: "12px",
        border: "none",
        borderRadius: "4px",
        cursor: "default",
        background: isOpen || hovered ? theme.hover : "transparent",
        color: isOpen ? theme.text : theme.textMuted,
        transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)",
        transform: hovered ? "translateY(-1px)" : "translateY(0)",
      }}
      onClick={onClick}
      onMouseEnter={() => {
        setHovered(true);
        onMouseEnter();
      }}
      onMouseLeave={() => setHovered(false)}
    >
      {label}
    </button>
  );
}

function MenuBar({ theme, onCommand, workspacePath }) {
  const [openMenu, setOpenMenu] = useState(null);
  const barRef = useRef(null);

  // Close on click outside
  useEffect(() => {
    if (!openMenu) return;
    const handleClick = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("mousedown", handleClick);
    return () => window.removeEventListener("mousedown", handleClick);
  }, [openMenu]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleTriggerClick = (e, label) => {
    e.stopPropagation();
    setOpenMenu((prev) => (prev === label ? null : label));
  };

  const handleTriggerMouseEnter = (label) => {
    // If a menu is already open, switch immediately on hover
    if (openMenu && openMenu !== label) {
      setOpenMenu(label);
    }
  };

  const handleItemClick = (e, cmd) => {
    e.stopPropagation();
    setOpenMenu(null);
    if (onCommand) onCommand(cmd);
  };

  return (
    <div
      ref={barRef}
      className="flex items-center h-7 select-none flex-shrink-0"
      style={{
        background: theme.menuBgSolid,
        borderBottom: `1px solid ${theme.border}`,
        zIndex: 100,
      }}
    >
      {/* Devante branding */}
      <span
        className="font-display font-bold text-xs mr-1 px-3 flex-shrink-0"
        style={{
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2 || "#818cf8"})`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          letterSpacing: "0.02em",
        }}
      >
        Devante
      </span>

      {/* Divider */}
      <div
        className="w-px h-4 mx-1 flex-shrink-0"
        style={{ background: theme.border }}
      />

      {/* Menu triggers */}
      <div className="flex items-center h-full">
        {MENUS.map((menu) => (
          <div key={menu.label} className="relative h-full flex items-center">
            <MenuTrigger
              label={menu.label}
              isOpen={openMenu === menu.label}
              theme={theme}
              onClick={(e) => handleTriggerClick(e, menu.label)}
              onMouseEnter={() => handleTriggerMouseEnter(menu.label)}
            />

            <AnimatePresence>
              {openMenu === menu.label && (
                <motion.div
                  key={menu.label + "-dropdown"}
                  variants={dropdownVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute top-full left-0 rounded-lg shadow-xl overflow-hidden"
                  style={{
                    marginTop: "2px",
                    minWidth: "240px",
                    background: theme.cardBg,
                    border: `1px solid ${theme.border}`,
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    zIndex: 200,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ padding: "4px 0" }}>
                    {menu.items.map((item, idx) => {
                      if (item.type === "separator") {
                        return (
                          <div
                            key={`sep-${idx}`}
                            style={{
                              height: "1px",
                              margin: "4px 0",
                              background: theme.border,
                            }}
                          />
                        );
                      }
                      return (
                        <MenuItem
                          key={item.cmd}
                          item={item}
                          theme={theme}
                          onItemClick={handleItemClick}
                        />
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      {/* Workspace path (right side) */}
      {workspacePath && (
        <div
          className="ml-auto pr-3 font-mono truncate max-w-xs flex-shrink-0"
          style={{ color: theme.textMuted, fontSize: 10 }}
          title={workspacePath}
        >
          {workspacePath}
        </div>
      )}
    </div>
  );
}

export default MenuBar;
