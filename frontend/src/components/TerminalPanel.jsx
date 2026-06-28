import { useRef, useEffect, useState } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import { io } from "socket.io-client";
import { Plus, X, ChevronDown } from "lucide-react";
import "xterm/css/xterm.css";

function TerminalPanel({ theme, workspacePath }) {
  const containerRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);
  const socketRef = useRef(null);
  const [terminals, setTerminals] = useState([{ id: 1, title: 'Terminal 1' }]);
  const [activeTerminalId, setActiveTerminalId] = useState(1);

  const createTerminal = () => {
    const newId = Math.max(...terminals.map(t => t.id)) + 1;
    setTerminals([...terminals, { id: newId, title: `Terminal ${newId}` }]);
    setActiveTerminalId(newId);
  };

  const closeTerminal = (id) => {
    if (terminals.length === 1) return; // Keep at least one terminal
    setTerminals(terminals.filter(t => t.id !== id));
    if (activeTerminalId === id) {
      setActiveTerminalId(terminals[0].id);
    }
  };

  useEffect(() => {
    // 1. Create terminal with theme-driven colors
    const term = new Terminal({
      theme: {
        background: theme.appBg,
        foreground: theme.text,
        cursor: theme.accent,
        cursorAccent: theme.appBg,
        black: "#000000",
        red: theme.error,
        green: theme.success,
        yellow: theme.warning,
        blue: theme.accent,
        magenta: theme.accent2 || "#c084fc",
        cyan: "#00e5ff",
        white: theme.text,
        brightBlack: theme.textMuted,
        brightRed: theme.error,
        brightGreen: theme.success,
        brightYellow: theme.warning,
        brightBlue: theme.accentHover,
        brightMagenta: theme.accent2 || "#d8b4fe",
        brightCyan: "#6bffca",
        brightWhite: "#ffffff",
      },
      fontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.4,
      cursorBlink: true,
      cursorStyle: "bar",
      scrollback: 5000,
      convertEol: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // 2. Mount to DOM
    if (containerRef.current) {
      term.open(containerRef.current);
      setTimeout(() => fitAddon.fit(), 0);
    }

    // 3. Socket
    const socket = io("/");
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("start-terminal", { cwd: workspacePath });
    });

    socket.on("disconnect", () => {
      term.write("\r\n\x1b[31m[Disconnected from server]\x1b[0m\r\n");
    });

    socket.on("terminal-output", ({ data }) => term.write(data));

    socket.on("terminal-close", ({ code }) => {
      term.write(`\r\n\x1b[33m[Shell exited with code ${code}]\x1b[0m\r\n`);
    });

    // 4. Keyboard input from xterm → socket
    term.onData((data) => {
      if (socket.connected) {
        socket.emit("terminal-input", { input: data });
      }
    });

    // 5. Resize observer + window resize
    const handleResize = () => fitAddonRef.current?.fit();
    window.addEventListener("resize", handleResize);

    const ro = new ResizeObserver(() => fitAddonRef.current?.fit());
    if (containerRef.current) ro.observe(containerRef.current);

    return () => {
      window.removeEventListener("resize", handleResize);
      ro.disconnect();
      term.dispose();
      socket.disconnect();
    };
  }, [workspacePath, theme]);

  const activeTerminal = terminals.find(t => t.id === activeTerminalId);

  return (
    <div className="flex flex-col h-full" style={{ background: theme.appBg }}>
      {/* Terminal Top Bar */}
      <div 
        className="flex items-center justify-between px-2 py-1 border-b"
        style={{ 
          background: theme.panelBg, 
          borderColor: theme.border,
          minHeight: '32px'
        }}
      >
        <div className="flex items-center gap-1 flex-1 overflow-x-auto">
          {terminals.map((terminal) => (
            <button
              key={terminal.id}
              onClick={() => setActiveTerminalId(terminal.id)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs flex-shrink-0 ${
                activeTerminalId === terminal.id 
                  ? 'opacity-100' 
                  : 'opacity-60 hover:opacity-100'
              }`}
              style={{
                background: activeTerminalId === terminal.id ? theme.selection : 'transparent',
                color: theme.text,
                border: activeTerminalId === terminal.id ? `1px solid ${theme.accent}` : 'none'
              }}
            >
              <span>{terminal.title}</span>
              {terminals.length > 1 && (
                <X 
                  size={12} 
                  className="hover:text-red-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTerminal(terminal.id);
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <button
          onClick={createTerminal}
          className="p-1 rounded hover:opacity-80"
          style={{ color: theme.text }}
          title="New Terminal"
        >
          <Plus size={16} />
        </button>
      </div>
      
      {/* Terminal Content */}
      <div
        ref={containerRef}
        className="flex-1"
        style={{ background: theme.appBg }}
      />
    </div>
  );
}

export default TerminalPanel;
