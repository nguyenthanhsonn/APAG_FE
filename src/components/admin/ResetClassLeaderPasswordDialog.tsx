'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { StudentManagementItem } from '../../types';
import { getUserFriendlyError } from '../../utils/adminData';

interface Props {
  user: StudentManagementItem;
  onCancel: () => void;
  onSubmit: (newPassword: string) => Promise<void>;
}

export default function ResetClassLeaderPasswordDialog({ user, onCancel, onSubmit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const classCode = user.managedClasses?.[0]?.code;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get('newPassword') ?? '');
    if (newPassword !== fields.get('confirmPassword')) {
      setError('Hai mật khẩu chưa khớp.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(newPassword);
    } catch (err) {
      setError(getUserFriendlyError(err, 'Không thể đặt lại mật khẩu. Vui lòng thử lại.'));
      setSubmitting(false);
    }
  }

  const inputClass = 'mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20';

  return (
    <dialog
      ref={dialog}
      aria-labelledby="handover-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-2xl backdrop:bg-black/40"
    >
      <h2 id="handover-title" className="text-lg font-bold">Đặt lại mật khẩu lớp trưởng</h2>
      <p className="mt-1 text-sm text-gray-700">
        <strong>{user.username}</strong>{classCode && ` · Lớp ${classCode}`}
      </p>
      <p className="mt-3 text-sm text-gray-600">Các phiên đăng nhập cũ sẽ bị thu hồi. Hãy bàn giao mật khẩu mới cho lớp trưởng.</p>
      {!user.isActive && (
        <p className="mt-2 text-sm text-amber-800">Tài khoản đang khóa. Hãy mở khóa sau khi đặt mật khẩu để người nhận có thể đăng nhập.</p>
      )}
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <label className="block text-sm font-semibold">
          Mật khẩu mới
          <input name="newPassword" type="password" autoComplete="new-password" minLength={8} required disabled={submitting} className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-gray-600">Tối thiểu 8 ký tự</span>
        </label>
        <label className="block text-sm font-semibold">
          Nhập lại mật khẩu mới
          <input name="confirmPassword" type="password" autoComplete="new-password" required disabled={submitting} className={inputClass} />
        </label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={submitting} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50">
            Hủy
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-[#0B3A82] px-4 py-2 text-sm font-semibold text-white hover:bg-[#104E92] disabled:opacity-60">
            {submitting ? 'Đang lưu…' : 'Đặt lại mật khẩu'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
