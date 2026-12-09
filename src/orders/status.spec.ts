import { canMove } from './status';

describe('order status transitions', () => {
  it('follows new → confirmed → shipped → delivered', () => {
    expect(canMove('new', 'confirmed')).toBe(true);
    expect(canMove('confirmed', 'shipped')).toBe(true);
    expect(canMove('shipped', 'delivered')).toBe(true);
  });

  it('allows cancelling only before shipping, and final states stay final', () => {
    expect(canMove('new', 'cancelled')).toBe(true);
    expect(canMove('confirmed', 'cancelled')).toBe(true);
    expect(canMove('shipped', 'cancelled')).toBe(false);
    expect(canMove('delivered', 'new')).toBe(false);
    expect(canMove('cancelled', 'confirmed')).toBe(false);
    expect(canMove('new', 'delivered')).toBe(false);
  });
});
