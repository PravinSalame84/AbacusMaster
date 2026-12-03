// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import Competitions from './Competition.jsx';

HTMLDialogElement.prototype.showModal ||= function () { this.open = true; };
HTMLDialogElement.prototype.close ||= function () { this.open = false; };
beforeEach(() => { localStorage.clear(); cleanup(); });

describe('competition flow', () => {
  it('instructions → answer → confirm submit → results, with refresh recovery', () => {
    render(<Competitions />);
    fireEvent.click(screen.getByText('Beginner').closest('button'));
    const start = screen.getByText('Start competition');
    expect(start.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(start);
    expect(screen.getByText(/Question 1 of 10/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('radio')[0]);
    // simulate a refresh: unmount and remount, the attempt and answer survive
    cleanup(); render(<Competitions />);
    expect(screen.getAllByRole('radio')[0].getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByText(/correct answer/i)).toBeNull(); // no answers leak before submit
    fireEvent.click(screen.getByText('Submit paper'));
    const submit = screen.getAllByText('Submit').find(b => b.tagName === 'BUTTON');
    fireEvent.click(submit); fireEvent.click(submit); // double click must not double-record
    expect(screen.getByText('Answer review')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('amc-results'))).toHaveLength(1);
    expect(localStorage.getItem('amc-active')).toBeNull();
  });
  it('auto-submits when the deadline has passed', () => {
    render(<Competitions />);
    fireEvent.click(screen.getByText('Beginner').closest('button'));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Start competition'));
    const a = JSON.parse(localStorage.getItem('amc-active')); a.deadline = Date.now() - 1000;
    localStorage.setItem('amc-active', JSON.stringify(a));
    cleanup(); render(<Competitions />);
    expect(screen.getByText(/Submitted automatically/)).toBeTruthy();
  });
});
