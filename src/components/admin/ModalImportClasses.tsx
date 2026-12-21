'use client';

import { useEffect, useRef, useState } from 'react';
import { saveAs } from 'file-saver';
import { API_Admin, type ClassImportPreview } from '../../api/API_Admin';
import type { ApiError } from '../../api/api';
import { getUserFriendlyError } from '../../utils/adminData';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

type Operation = 'download' | 'preview' | 'confirm';

function getRowErrors(error: unknown): string[] {
  const details = (error as ApiError | null)?.errors;
  if (!Array.isArray(details)) return [];

  return details.flatMap((item) => {
    if (typeof item?.field !== 'string' || typeof item?.error !== 'string') return [];
    const row = /^row (\d+)$/.exec(item.field)?.[1];
    if (!row) return [];
    return [`Dòng ${row} · ${getUserFriendlyError(item.error, 'Dữ liệu không hợp lệ.')}`];
  });
}

export default function ModalImportClasses({ onClose, onSuccess }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const operation = useRef<Operation | null>(null);
  const [pending, setPending] = useState<Operation | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ClassImportPreview | null>(null);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [rowErrors, setRowErrors] = useState<string[]>([]);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    if (!operation.current) onClose();
  }

  async function run(action: Operation, task: () => Promise<void>, fallback: string) {
    if (operation.current) return;
    operation.current = action;
    setPending(action);
    setError('');
    setRowErrors([]);
    try {
      await task();
    } catch (err) {
      if (action === 'confirm') setPreview(null);
      setError(getUserFriendlyError(err, fallback));
      setRowErrors(getRowErrors(err));
    } finally {
      operation.current = null;
      setPending(null);
    }
  }

  function downloadTemplate() {
    return run('download', async () => {
      saveAs(await API_Admin.downloadClassImportTemplate(), 'mau_import_lop.xlsx');
    }, 'Không thể tải mẫu Excel. Vui lòng thử lại.');
  }

  function showPreview() {
    if (!file) return;
    if (!/\.xlsx?$/i.test(file.name)) {
      setError('Vui lòng chọn file .xlsx hoặc .xls.');
      return;
    }
    return run('preview', async () => {
      setPreview(null);
      setImportedCount(null);
      setPreview(await API_Admin.previewClassImport(file));
    }, 'Không thể xem trước file. Vui lòng kiểm tra dữ liệu Excel.');
  }

  function confirmImport() {
    if (!preview?.importToken || preview.failedCount || !preview.previewCount) return;
    return run('confirm', async () => {
      const result = await API_Admin.confirmClassImport(preview.importToken);
      setPreview(null);
      setImportedCount(result.createdCount);
      onSuccess();
    }, 'Không thể xác nhận nhập lớp. Vui lòng xem trước file lại.');
  }

  const secondary = 'rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50';
  const primary = 'rounded-lg bg-[#0B3A82] px-4 py-2 text-sm font-semibold text-white hover:bg-[#104E92] disabled:opacity-50';

  return (
    <dialog
      ref={dialog}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 text-gray-900 shadow-2xl backdrop:bg-black/40"
      aria-labelledby="class-import-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <h2 id="class-import-title" className="text-lg font-bold">Nhập lớp từ Excel</h2>
      <p className="mt-2 text-sm text-gray-600">
        Thay các dòng ví dụ bằng dữ liệu của bạn. Năm tuyển sinh được suy ra từ ký hiệu khóa như K26 hoặc dùng năm hiện tại.
      </p>
      <div className="mt-4 space-y-4">
        <button type="button" className={secondary} disabled={!!pending} onClick={downloadTemplate}>
          {pending === 'download' ? 'Đang tải…' : 'Tải mẫu Excel'}
        </button>

        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 text-sm font-semibold">
            File Excel lớp học
            <input
              type="file"
              accept=".xlsx,.xls"
              className="mt-1 block w-full rounded-lg border border-gray-300 p-2 text-sm font-normal file:mr-3 file:rounded file:border-0 file:bg-blue-50 file:px-2 file:py-1 file:text-blue-900"
              disabled={!!pending}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setPreview(null);
                setImportedCount(null);
                setError('');
                setRowErrors([]);
              }}
            />
          </label>
          <button type="button" className={primary} disabled={!file || !!pending} onClick={showPreview}>
            {pending === 'preview' ? 'Đang kiểm tra…' : 'Xem trước'}
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {rowErrors.length ? (
              <>
                <p className="font-semibold">File có dòng chưa hợp lệ</p>
                <ul className="mt-1 max-h-28 list-disc overflow-y-auto pl-5">
                  {rowErrors.map((message, index) => <li key={index}>{message}</li>)}
                </ul>
              </>
            ) : error}
          </div>
        )}

        {preview && (
          <section aria-labelledby="class-import-preview-title">
            <h3 id="class-import-preview-title" className="text-sm font-bold">Xem trước {preview.previewCount} lớp</h3>
            <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50">
                  <tr>
                    {['Mã lớp', 'Tên lớp', 'Khoa', 'Ngành', 'Năm tuyển sinh'].map((label) => (
                      <th key={label} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.previewClasses.map((row) => (
                    <tr key={row.code} className="border-t border-gray-100">
                      <td className="whitespace-nowrap px-3 py-2 font-medium">{row.code}</td>
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="px-3 py-2">{row.facultyName}</td>
                      <td className="px-3 py-2">{row.majorName}</td>
                      <td className="px-3 py-2">{row.enrollmentYear}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {importedCount !== null && (
          <p role="status" className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-800">
            Đã nhập {importedCount} lớp.
          </p>
        )}

        <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
          <button type="button" className={secondary} disabled={!!pending} onClick={close}>Đóng</button>
          <button
            type="button"
            className={primary}
            disabled={!preview?.importToken || !preview.previewCount || !!preview.failedCount || !!pending}
            onClick={confirmImport}
          >
            {pending === 'confirm' ? 'Đang nhập…' : 'Xác nhận nhập'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
