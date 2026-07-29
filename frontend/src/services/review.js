import { STORAGE_KEYS } from '../constants';
import { readJson, writeJson } from '../utils';
import { apiDelete, apiGet, apiPost, apiPostForm, apiPut } from './apiClient.js';

const rememberApiFailure = (error) => console.warn('Homer API review sync failed:', error);

const normalizeImageUrl = (value) => {
  const url = typeof value === 'string' ? value.trim() : '';
  return /^(data:|blob:)/i.test(url) ? '' : url;
};

const normalizeReview = (review) => {
  const imageValues = Array.isArray(review?.images) && review.images.length
    ? review.images
    : [review?.image];
  const images = imageValues
    .map(normalizeImageUrl)
    .filter(Boolean);

  return {
    ...review,
    image: images[0] || null,
    images,
    avatarUrl: normalizeImageUrl(review?.avatarUrl)
  };
};

export const getReviews = () => {
  const reviews = readJson(null, STORAGE_KEYS.REVIEWS, []);
  return Array.isArray(reviews) ? reviews.map(normalizeReview) : [];
};

export const saveReviews = (reviews) => {
  const normalizedReviews = Array.isArray(reviews) ? reviews.map(normalizeReview) : [];
  const nextReviews = writeJson(null, STORAGE_KEYS.REVIEWS, normalizedReviews);
  apiPut('/reviews', { reviews: nextReviews }).catch(rememberApiFailure);
  return nextReviews;
};

export const upsertReview = (review) => {
  const reviews = getReviews();
  const normalizedReview = normalizeReview(review);
  const index = reviews.findIndex((item) => item.bookingCode === review.bookingCode || item.id === review.id);

  if (index >= 0) {
    reviews[index] = { ...reviews[index], ...normalizedReview };
  } else {
    reviews.unshift(normalizedReview);
  }

  const nextReviews = writeJson(null, STORAGE_KEYS.REVIEWS, reviews);
  apiPost('/reviews', { review }).catch(rememberApiFailure);
  return nextReviews;
};

export const upsertReviewWithApi = async (review, imageFiles = []) => {
  const formData = new FormData();
  const fields = {
    bookingCode: review.bookingCode,
    stars: review.stars ?? review.rating,
    rating: review.rating ?? review.stars,
    comment: review.comment ?? '',
    date: review.date ?? ''
  };

  if (review.id !== undefined && review.id !== null && review.id !== '') {
    formData.append('review[id]', String(review.id));
  }
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(`review[${key}]`, String(value));
    }
  });
  (Array.isArray(review.images) ? review.images : [])
    .filter((image) => (
      typeof image === 'string' &&
      !image.startsWith('blob:') &&
      !image.startsWith('data:image/')
    ))
    .forEach((image) => formData.append('review[images][]', image));
  imageFiles.forEach((file) => {
    if (typeof File !== 'undefined' && file instanceof File) {
      formData.append('image_files[]', file, file.name);
    }
  });

  const response = await apiPostForm('/reviews', formData);
  const savedReview = normalizeReview(response.data || review);
  const reviews = getReviews();
  const index = reviews.findIndex((item) => (
    String(item.id) === String(savedReview.id) ||
    String(item.bookingCode || '') === String(savedReview.bookingCode || review.bookingCode || '')
  ));

  if (index >= 0) {
    reviews[index] = { ...reviews[index], ...savedReview };
  } else {
    reviews.unshift(savedReview);
  }

  writeJson(null, STORAGE_KEYS.REVIEWS, reviews);
  return savedReview;
};

export const loadReviewsFromApi = async () => {
  const response = await apiGet('/reviews');
  const reviews = Array.isArray(response.data) ? response.data.map(normalizeReview) : [];
  writeJson(null, STORAGE_KEYS.REVIEWS, reviews);
  return reviews;
};

export const deleteReview = async (review) => {
  const id = review?.id;
  const reviews = getReviews();
  const nextReviews = reviews.filter((item) => {
    if (id !== undefined && id !== null && id !== '') {
      return String(item.id) !== String(id);
    }
    return String(item.bookingCode || '') !== String(review?.bookingCode || '');
  });

  if (Number.isFinite(Number(id))) {
    await apiDelete(`/reviews/${encodeURIComponent(id)}`);
  } else {
    await apiPut('/reviews', { reviews: nextReviews });
  }

  writeJson(null, STORAGE_KEYS.REVIEWS, nextReviews);
  return nextReviews;
};
