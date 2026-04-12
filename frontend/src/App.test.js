import { render, screen } from '@testing-library/react';
import App from './App';

test('renderiza página inicial com botão Conhecer', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /conhecer/i })).toBeInTheDocument();
});
