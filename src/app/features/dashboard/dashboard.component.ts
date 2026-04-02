import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { TaskService } from '../../core/services/task.service';
import { Task } from '../../core/models/task.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly taskService = inject(TaskService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly tasks = signal<Task[]>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly editingTaskId = signal<number | null>(null);
  readonly currentUser = this.authService.currentUser;
  readonly completedCount = computed(() => this.tasks().filter((task) => task.completed).length);
  readonly pendingCount = computed(() => this.tasks().filter((task) => !task.completed).length);

  readonly taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    completed: [false]
  });

  constructor() {
    this.loadTasks();
  }

  loadTasks(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.taskService
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: (tasks) => this.tasks.set(tasks),
        error: (error: HttpErrorResponse) => this.handleError(error, 'Unable to load tasks.')
      });
  }

  submitTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const payload = this.taskForm.getRawValue();
    const editingTaskId = this.editingTaskId();
    const request$ = editingTaskId
      ? this.taskService.update(editingTaskId, payload)
      : this.taskService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: (task) => {
          if (editingTaskId) {
            this.tasks.set(this.tasks().map((item) => (item.id === task.id ? task : item)));
          } else {
            this.tasks.set([task, ...this.tasks()]);
          }
          this.resetForm();
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'Unable to save task.')
      });
  }

  editTask(task: Task): void {
    this.editingTaskId.set(task.id);
    this.taskForm.setValue({
      title: task.title,
      description: task.description,
      completed: task.completed
    });
  }

  toggleTask(task: Task): void {
    this.taskService
      .update(task.id, {
        title: task.title,
        description: task.description,
        completed: !task.completed
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedTask) => {
          this.tasks.set(this.tasks().map((item) => (item.id === updatedTask.id ? updatedTask : item)));
          if (this.editingTaskId() === updatedTask.id) {
            this.editTask(updatedTask);
          }
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'Unable to update task status.')
      });
  }

  deleteTask(taskId: number): void {
    this.taskService
      .delete(taskId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.tasks.set(this.tasks().filter((task) => task.id !== taskId));
          if (this.editingTaskId() === taskId) {
            this.resetForm();
          }
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'Unable to delete task.')
      });
  }

  cancelEdit(): void {
    this.resetForm();
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/auth']);
  }

  private resetForm(): void {
    this.editingTaskId.set(null);
    this.taskForm.reset({
      title: '',
      description: '',
      completed: false
    });
  }

  private handleError(error: HttpErrorResponse, fallbackMessage: string): void {
    if (error.status === 401) {
      this.authService.logout();
      void this.router.navigate(['/auth']);
      return;
    }

    this.errorMessage.set(error.error?.message || fallbackMessage);
  }
}
