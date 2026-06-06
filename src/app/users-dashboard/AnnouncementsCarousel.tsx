'use client';

import { useState, useEffect } from 'react';
import { Announcement } from '@/types/announcement';

interface AnnouncementsCarouselProps {
  announcements: Announcement[];
}

export default function AnnouncementsCarousel({ announcements }: AnnouncementsCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (announcements.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % announcements.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [announcements.length]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONGOING':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'EXPIRED':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ONGOING':
        return '🟢';
      case 'SCHEDULED':
        return '📅';
      case 'EXPIRED':
        return '✓';
      default:
        return '📢';
    }
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % announcements.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + announcements.length) % announcements.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        📢 Announcements
        <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
          ({announcements.length})
        </span>
      </h3>

      {announcements.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-5xl mb-3">📭</div>
          <p className="text-gray-500 dark:text-gray-400">No announcements at the moment</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Check back soon!</p>
        </div>
      ) : (
        <div className="relative">
          <div className="overflow-hidden rounded-lg">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {announcements.map((announcement) => (
                <div key={announcement.id} className="w-full flex-shrink-0">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="text-xl">{getStatusIcon(announcement.status)}</span>
                        <h4 className="text-lg font-bold text-gray-900 dark:text-white">
                          {announcement.title}
                        </h4>
                      </div>
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${getStatusColor(
                          announcement.status
                        )}`}
                      >
                        {announcement.status}
                      </span>
                    </div>

                    <p className="text-gray-600 dark:text-gray-300 mb-3 leading-relaxed whitespace-pre-wrap text-sm">
                      {announcement.message}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-200 dark:border-gray-600">
                      <div className="flex items-center gap-1">
                        <span>🗓️</span>
                        <span>{formatDate(announcement.startAt)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span>⏰</span>
                        <span>{formatDate(announcement.endAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {announcements.length > 1 && (
            <>
              <button
                onClick={prevSlide}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 bg-white dark:bg-gray-600 rounded-full p-2 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-500 transition-colors z-10"
                aria-label="Previous announcement"
              >
                <svg
                  className="w-5 h-5 text-gray-600 dark:text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <button
                onClick={nextSlide}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 bg-white dark:bg-gray-600 rounded-full p-2 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-500 transition-colors z-10"
                aria-label="Next announcement"
              >
                <svg
                  className="w-5 h-5 text-gray-600 dark:text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <div className="flex justify-center gap-2 mt-4">
                {announcements.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToSlide(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index === currentSlide
                        ? 'w-8 bg-blue-500'
                        : 'w-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                    }`}
                    aria-label={`Go to announcement ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
