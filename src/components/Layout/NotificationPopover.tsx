'use client';

import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Clock,
  AlertTriangle,
  ClipboardList,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Inbox,
  ExternalLink,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  isRead: boolean;
  createdAt?: string;
  type?: string;
}

interface NotificationPopoverProps {
  notifications: NotificationItem[];
  unreadCount: number;
  isOpen: boolean;
  onClose: () => void;
  onMarkAsRead: (notification: NotificationItem) => void;
  onMarkAllRead: () => void;
}

type NotificationCategory = 'reminder' | 'evaluation' | 'completed' | 'general';

function getCategoryInfo(title: string, desc: string): {
  category: NotificationCategory;
  label: string;
  tagClass: string;
  iconBg: string;
  iconColor: string;
  Icon: React.ElementType;
} {
  const text = `${title} ${desc}`.toLowerCase();

  if (
    text.includes('nhắc nhở') ||
    text.includes('chưa nộp') ||
    text.includes('hạn chót') ||
    text.includes('hết hạn') ||
    text.includes('cảnh báo')
  ) {
    return {
      category: 'reminder',
      label: 'Nhắc nhở',
      tagClass: 'bg-amber-50 text-amber-700',
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      Icon: AlertTriangle,
    };
  }

  if (
    text.includes('đánh giá') ||
    text.includes('mở') ||
    text.includes('phiếu') ||
    text.includes('rèn luyện')
  ) {
    return {
      category: 'evaluation',
      label: 'Đánh giá RL',
      tagClass: 'bg-blue-50 text-blue-700',
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      Icon: ClipboardList,
    };
  }

  if (
    text.includes('kết thúc') ||
    text.includes('hoàn thành') ||
    text.includes('đã duyệt') ||
    text.includes('thành công')
  ) {
    return {
      category: 'completed',
      label: 'Thông báo',
      tagClass: 'bg-emerald-50 text-emerald-700',
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      Icon: CheckCircle2,
    };
  }

  return {
    category: 'general',
    label: 'Tin tức',
    tagClass: 'bg-slate-100 text-slate-600',
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600',
    Icon: Bell,
  };
}

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return 'Gần đây';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Gần đây';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Vừa xong';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} giờ trước`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} ngày trước`;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatFullDateTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function parseSemesterFromText(text: string): { semester?: string; year?: string } | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  let semester: string | undefined;
  let year: string | undefined;

  if (lower.includes('học kỳ 1') || lower.includes('hk1') || lower.includes('kỳ 1')) {
    semester = 'HK1';
  } else if (lower.includes('học kỳ 2') || lower.includes('hk2') || lower.includes('kỳ 2')) {
    semester = 'HK2';
  } else if (lower.includes('học kỳ hè') || lower.includes('hk hè') || lower.includes('kỳ hè') || lower.includes('summer')) {
    semester = 'SUMMER';
  }

  const yearRangeMatch = text.match(/(\d{4}\s*-\s*\d{4})/);
  if (yearRangeMatch) {
    year = yearRangeMatch[1].replace(/\s+/g, '');
  } else {
    const singleYearMatch = text.match(/năm\s*học\s*(\d{4})/i) || text.match(/năm\s*(\d{4})/i);
    if (singleYearMatch) {
      year = singleYearMatch[1];
    }
  }

  return { semester, year };
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  notifications,
  unreadCount,
  isOpen,
  onClose,
  onMarkAsRead,
  onMarkAllRead,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === 'unread') return !item.isRead;
    return true;
  });

  const handleToggleExpand = (item: NotificationItem) => {
    if (!item.isRead) {
      onMarkAsRead(item);
    }
    setExpandedId((prev) => (prev === item.id ? null : item.id));
  };

  const handleGoToEvaluation = (e: React.MouseEvent, item?: NotificationItem) => {
    e.stopPropagation();
    onClose();

    const parsed = item ? parseSemesterFromText(`${item.title} ${item.description}`) : null;
    const query = new URLSearchParams();
    if (parsed?.semester) query.set('semester', parsed.semester);
    if (parsed?.year) query.set('year', parsed.year);
    query.set('autoStart', 'true');

    const queryString = query.toString();
    const targetUrl = `/student/evaluation${queryString ? `?${queryString}` : ''}`;

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('notification_go_to_evaluation', {
          detail: {
            semester: parsed?.semester,
            year: parsed?.year,
            autoStart: true,
          },
        }),
      );
    }

    router.push(targetUrl);
  };

  const isEvaluationRelated = (title: string, desc: string) => {
    const text = `${title} ${desc}`.toLowerCase();
    return (
      text.includes('đánh giá') ||
      text.includes('rèn luyện') ||
      text.includes('phiếu') ||
      text.includes('kết thúc')
    );
  };

  return (
    <div
      className="absolute right-0 mt-2.5 w-[380px] sm:w-[410px] max-w-[calc(100vw-24px)] origin-top-right rounded-2xl border border-slate-200/80 bg-white shadow-[0_16px_48px_-12px_rgba(15,23,42,0.14),0_4px_16px_-4px_rgba(15,23,42,0.06)] ring-1 ring-slate-950/[0.03] focus:outline-none animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-150 ease-out z-50 overflow-hidden flex flex-col"
      style={{ maxHeight: 'calc(100vh - 90px)' }}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-0 bg-white border-b border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-slate-900 tracking-tight">
              Thông báo & Yêu cầu
            </h3>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-red-50 text-brand-primary">
                {unreadCount}
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-primary transition-colors py-1 px-2 -mr-2 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <CheckCheck size={14} />
              <span>Đọc tất cả</span>
            </button>
          )}
        </div>

        {/* Underline Filter Tabs */}
        <div className="mt-3 flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`relative pb-2.5 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Tất cả</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {notifications.length}
            </span>
            {activeTab === 'all' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-slate-900" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('unread')}
            className={`relative pb-2.5 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'unread'
                ? 'text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Chưa đọc</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                activeTab === 'unread'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {unreadCount}
            </span>
            {activeTab === 'unread' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-slate-900" />
            )}
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto max-h-[400px] divide-y divide-slate-100 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full">
        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
              <Inbox size={20} />
            </div>
            <p className="text-sm font-medium text-slate-800">
              {activeTab === 'unread' ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo nào'}
            </p>
            <p className="mt-1 text-xs text-slate-400 max-w-[240px] leading-relaxed">
              {activeTab === 'unread'
                ? 'Bạn đã xem hết tất cả thông báo!'
                : 'Mọi thông báo và nhắc nhở học vụ sẽ hiển thị ở đây.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const meta = getCategoryInfo(item.title, item.description);
            const Icon = meta.Icon;
            const timeAgo = formatRelativeTime(item.createdAt);
            const isExpanded = expandedId === item.id;
            const relatesToEvaluation = isEvaluationRelated(item.title, item.description);

            return (
              <div
                key={item.id}
                onClick={() => handleToggleExpand(item)}
                className={`group relative px-4 py-3.5 transition-colors cursor-pointer select-none ${
                  !item.isRead
                    ? 'bg-blue-50/35 hover:bg-blue-50/55'
                    : isExpanded
                      ? 'bg-slate-50/60'
                      : 'bg-white hover:bg-slate-50/80'
                }`}
              >
                {/* Unread left accent */}
                {!item.isRead && (
                  <span className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-blue-600" />
                )}

                <div className="flex items-start gap-3">
                  {/* Category Icon */}
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.iconBg} ${meta.iconColor}`}
                  >
                    <Icon size={16} />
                  </div>

                  {/* Notification Content */}
                  <div className="flex-1 min-w-0">
                    {/* Meta row: Category + Time + Unread dot */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${meta.tagClass}`}
                      >
                        {meta.label}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock size={11} />
                          {timeAgo}
                        </span>
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                        )}
                      </div>
                    </div>

                    {/* Title */}
                    <h4
                      className={`text-[13px] font-semibold leading-snug text-slate-900 ${
                        isExpanded ? '' : 'line-clamp-1'
                      }`}
                    >
                      {item.title}
                    </h4>

                    {/* Description */}
                    <p
                      className={`mt-1 text-xs leading-relaxed text-slate-500 ${
                        isExpanded ? 'whitespace-pre-wrap text-slate-600' : 'line-clamp-2'
                      }`}
                    >
                      {item.description}
                    </p>

                    {/* Expanded details & Action */}
                    {isExpanded ? (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/70 space-y-2.5 animate-in fade-in-0 duration-150">
                        {item.createdAt && (
                          <div className="text-[11px] text-slate-400">
                            Thời gian gửi: {formatFullDateTime(item.createdAt)}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          {relatesToEvaluation ? (
                            <button
                              type="button"
                              onClick={(e) => handleGoToEvaluation(e, item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-primary text-white hover:bg-red-700 transition-colors cursor-pointer active:scale-[0.98]"
                            >
                              <span>Đi tới Đánh giá rèn luyện</span>
                              <ExternalLink size={12} />
                            </button>
                          ) : (
                            <span />
                          )}

                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-colors">
                            <span>Thu gọn</span>
                            <ChevronDown size={13} className="rotate-180" />
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 flex items-center justify-end text-[11px] font-medium text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="inline-flex items-center gap-0.5">
                          Chi tiết
                          <ChevronDown size={12} />
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
        <button
          type="button"
          onClick={(e) => {
            const evalItem = notifications.find((n) => isEvaluationRelated(n.title, n.description));
            handleGoToEvaluation(e, evalItem);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:text-red-700 transition-colors py-0.5 cursor-pointer"
        >
          <span>Xem phiếu đánh giá</span>
          <ArrowRight size={13} />
        </button>
        <span className="text-[11px] text-slate-400">
          {notifications.length} thông báo
        </span>
      </div>
    </div>
  );
};
