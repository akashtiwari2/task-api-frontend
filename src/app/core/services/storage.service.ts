import { Injectable } from '@angular/core';
import { AuthResponse } from '../models/auth.models';

const TOKEN_KEY = 'task_app_token';
const USER_KEY = 'task_app_user';

@Injectable({ providedIn: 'root' })
export class StorageService {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  setSession(auth: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  }

  getUser(): AuthResponse['user'] | null {
    const value = localStorage.getItem(USER_KEY);
    return value ? JSON.parse(value) : null;
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
