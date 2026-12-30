// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App.jsx';

const press = (target, code) => act(() => void fireEvent.keyDown(target, { code }));
const click = element => act(() => void fireEvent.click(element));
const stat = name => screen.getByText(name, { selector: 'dt' }).nextSibling.textContent;
const button = name => screen.getByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  render(<App />);
});
afterEach(cleanup);

describe('keyboard', () => {
  it('steps on Space from the page, but leaves Enter and Space to a focused button', () => {
    press(document.body, 'Space');
    expect(stat('STEPS')).toBe('1');
    press(button('Binary Decrement'), 'Enter');
    press(button('Binary Decrement'), 'Space');
    expect(stat('STEPS')).toBe('1');
    expect(stat('STATUS')).toContain('READY');
  });

  it('does not take over browser shortcuts such as reload', () => {
    press(document.body, 'Space');
    const event = new KeyboardEvent('keydown', { code: 'KeyR', metaKey: true, cancelable: true, bubbles: true });
    act(() => void document.body.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);
    expect(stat('STEPS')).toBe('1');
  });

  it('ignores shortcuts while a dialog is open, and Escape closes it', () => {
    click(button('📚 Tutorial'));
    const dialog = screen.getByRole('dialog');
    press(document.body, 'Space');
    expect(stat('STEPS')).toBe('0');
    act(() => void fireEvent.keyDown(dialog, { key: 'Escape' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the first rule of a blank machine', () => {
  it('can be added with empty symbol fields, survives Reset and says why it stopped', () => {
    click(button('Blank (Custom)'));
    expect(stat('STATUS')).toContain('no rule for (q0, □)');
    const rules = within(screen.getByRole('region', { name: 'Transition rules' }));
    fireEvent.change(rules.getByLabelText('New rule: from state'), { target: { value: 'q0' } });
    fireEvent.change(rules.getByLabelText('New rule: next state'), { target: { value: 'HALT' } });
    click(rules.getByRole('button', { name: 'Add rule' }));
    click(button('→ Step'));
    expect(stat('STATUS')).toContain('halted in “HALT”');
    click(button('↺ Reset'));
    expect(rules.getByLabelText('Write symbol, rule for (q0, □)').value).toBe('□');
    expect(stat('STATUS')).toContain('READY');
  });

  it('explains what is missing instead of doing nothing', () => {
    click(button('Add rule'));
    expect(screen.getByText(/Choose the .from. and .to. states first/)).toBeTruthy();
  });
});

describe('import dialog', () => {
  it('shows the bad field and keeps the text', () => {
    click(button('📦 Import/Export'));
    const box = screen.getByLabelText('Program JSON');
    const broken = box.value.replace('"move": "R"', '"move": "X"');
    fireEvent.change(box, { target: { value: broken } });
    click(button('Import'));
    expect(screen.getByRole('alert').textContent).toContain('.move must be');
    expect(box.value).toBe(broken);
  });
});
