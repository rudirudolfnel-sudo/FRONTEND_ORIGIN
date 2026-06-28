import { render, screen, fireEvent } from '@testing-library/react';
import FileExplorer from '../components/FileExplorer';

describe('FileExplorer', () => {
  const mockTheme = {
    bg: '#1a1a1a',
    text: '#ffffff',
    textFaint: '#888888',
    inputBg: '#2a2a2a',
    borderFocus: '#3b82f6',
    hover: '#2a2a2a',
    selected: '#1e3a5f',
    accent: '#3b82f6',
    textMuted: '#666666',
  };

  const mockFiles = [
    {
      name: 'src',
      path: '/workspace/src',
      type: 'directory',
      children: [
        { name: 'index.js', path: '/workspace/src/index.js', type: 'file' },
        { name: 'App.jsx', path: '/workspace/src/App.jsx', type: 'file' },
      ],
    },
    {
      name: 'package.json',
      path: '/workspace/package.json',
      type: 'file',
    },
  ];

  const mockGitStatus = {
    '/workspace/src/index.js': 'modified',
    '/workspace/src/App.jsx': 'added',
  };

  it('should render file tree', () => {
    render(
      <FileExplorer
        theme={mockTheme}
        files={mockFiles}
        onFileSelect={() => {}}
        gitStatus={mockGitStatus}
      />
    );
    
    expect(screen.getByText('src')).toBeInTheDocument();
    expect(screen.getByText('package.json')).toBeInTheDocument();
  });

  it('should expand folder when clicked', () => {
    render(
      <FileExplorer
        theme={mockTheme}
        files={mockFiles}
        onFileSelect={() => {}}
        gitStatus={mockGitStatus}
      />
    );
    
    const folder = screen.getByText('src');
    fireEvent.click(folder);
    
    expect(screen.getByText('index.js')).toBeInTheDocument();
    expect(screen.getByText('App.jsx')).toBeInTheDocument();
  });

  it('should call onFileSelect when file is clicked', () => {
    const mockOnFileSelect = jest.fn();
    render(
      <FileExplorer
        theme={mockTheme}
        files={mockFiles}
        onFileSelect={mockOnFileSelect}
        gitStatus={mockGitStatus}
      />
    );
    
    const file = screen.getByText('package.json');
    fireEvent.click(file);
    
    expect(mockOnFileSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'package.json' })
    );
  });

  it('should display git status icons', () => {
    render(
      <FileExplorer
        theme={mockTheme}
        files={mockFiles}
        onFileSelect={() => {}}
        gitStatus={mockGitStatus}
      />
    );
    
    // Expand folder to see files
    fireEvent.click(screen.getByText('src'));
    
    // Git status icons should be present
    const gitIcons = screen.getAllByRole('img'); // Assuming icons are rendered as images
    expect(gitIcons.length).toBeGreaterThan(0);
  });

  it('should show item count for large directories', () => {
    const largeFiles = [
      {
        name: 'large-dir',
        path: '/workspace/large-dir',
        type: 'directory',
        children: Array(60).fill(null).map((_, i) => ({
          name: `file${i}.js`,
          path: `/workspace/large-dir/file${i}.js`,
          type: 'file',
        })),
      },
    ];

    render(
      <FileExplorer
        theme={mockTheme}
        files={largeFiles}
        onFileSelect={() => {}}
      />
    );
    
    expect(screen.getByText(/60 items/)).toBeInTheDocument();
  });
});
