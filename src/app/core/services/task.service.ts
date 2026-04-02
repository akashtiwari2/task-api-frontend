import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Task, TaskPayload } from '../models/task.models';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);

  list() {
    return this.http.get<Task[]>(`${environment.apiBaseUrl}/tasks`);
  }

  create(payload: TaskPayload) {
    return this.http.post<Task>(`${environment.apiBaseUrl}/tasks`, payload);
  }

  update(taskId: number, payload: TaskPayload) {
    return this.http.put<Task>(`${environment.apiBaseUrl}/tasks/${taskId}`, payload);
  }

  delete(taskId: number) {
    return this.http.delete<void>(`${environment.apiBaseUrl}/tasks/${taskId}`);
  }
}
