export type AppRole = 'customer' | 'staff' | 'admin';

export interface JwtPayload {
  sub: string;
  role: AppRole;
  // Customer-only
  phone?: string;
  // Employee-only
  username?: string;
  employeeCode?: string;
}

export interface CurrentUserData extends JwtPayload {}
