import { render, screen, fireEvent } from '@testing-library/react';
import SettingsPanel from '../components/SettingsPanel';

describe('SettingsPanel', () => {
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

  it('should render settings panel', () => {
    render(<SettingsPanel theme={mockTheme} onClose={() => {}} />);
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('should render API keys tab by default', () => {
    render(<SettingsPanel theme={mockTheme} onClose={() => {}} />);
    expect(screen.getByPlaceholderText('OpenAI API Key')).toBeInTheDocument();
  });

  it('should switch tabs when clicked', () => {
    render(<SettingsPanel theme={mockTheme} onClose={() => {}} />);
    
    const nvidiaTab = screen.getByText('NVIDIA');
    fireEvent.click(nvidiaTab);
    
    expect(screen.getByPlaceholderText('NVIDIA API Key')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', () => {
    const mockOnClose = jest.fn();
    render(<SettingsPanel theme={mockTheme} onClose={mockOnClose} />);
    
    const closeButton = screen.getByRole('button', { name: '' });
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('should filter tabs when searching', () => {
    render(<SettingsPanel theme={mockTheme} onClose={() => {}} />);
    
    const searchInput = screen.getByPlaceholderText('Search settings...');
    fireEvent.change(searchInput, { target: { value: 'nvidia' } });
    
    expect(screen.getByText('NVIDIA')).toBeInTheDocument();
  });

  it('should collapse and expand sections', () => {
    render(<SettingsPanel theme={mockTheme} onClose={() => {}} />);
    
    const sectionButton = screen.getByText('API Keys');
    fireEvent.click(sectionButton);
    
    // Section should be collapsed
    expect(screen.queryByPlaceholderText('OpenAI API Key')).not.toBeInTheDocument();
  });
});
