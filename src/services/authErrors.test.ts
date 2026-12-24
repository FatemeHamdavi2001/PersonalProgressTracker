import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readableFirebaseError } from './authErrors';

describe('readableFirebaseError', () => {
  it('explains registration and credential errors', () => {
    assert.equal(
      readableFirebaseError({ code: 'auth/email-already-in-use' }),
      'این نام کاربری قبلاً ثبت شده است. نام دیگری انتخاب کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/invalid-credential' }),
      'نام کاربری یا رمز ورود نادرست است.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/weak-password' }),
      'رمز ورود ضعیف است. یک رمز حداقل ۶ کاراکتری انتخاب کنید.'
    );
  });

  it('explains Firebase configuration and provider errors', () => {
    assert.equal(
      readableFirebaseError({ code: 'auth/operation-not-allowed' }),
      'ثبت‌نام با ایمیل و رمز عبور در Firebase فعال نیست. لطفاً با مدیر سیستم تماس بگیرید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/invalid-api-key' }),
      'تنظیمات اتصال برنامه به Firebase صحیح نیست. لطفاً با مدیر سیستم تماس بگیرید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/unauthorized-domain' }),
      'تنظیمات اتصال برنامه به Firebase صحیح نیست. لطفاً با مدیر سیستم تماس بگیرید.'
    );
  });

  it('explains Google sign-in popup errors', () => {
    assert.equal(
      readableFirebaseError({ code: 'auth/popup-closed-by-user' }),
      'پنجره ورود Google بسته شد. برای ادامه دوباره تلاش کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/popup-blocked' }),
      'مرورگر پنجره ورود Google را مسدود کرد. اجازه pop-up را برای این دامنه فعال کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/google-popup-timeout' }),
      'پنجره ورود Google پاسخی نداد. pop-up را ببندید و دوباره تلاش کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/account-exists-with-different-credential' }),
      'برای این ایمیل قبلاً حساب دیگری وجود دارد. با روش ورود قبلی وارد شوید.'
    );
  });

  it('groups transient connectivity and Firestore errors correctly', () => {
    const connectivityMessage = 'ارتباط با سرویس احراز هویت برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.';
    assert.equal(readableFirebaseError({ code: 'auth/network-request-failed' }), connectivityMessage);
    assert.equal(readableFirebaseError({ code: 'unavailable' }), connectivityMessage);
    assert.equal(readableFirebaseError({ code: 'deadline-exceeded' }), connectivityMessage);
    assert.equal(
      readableFirebaseError({ code: 'permission-denied' }),
      'دسترسی به اطلاعات حساب مجاز نیست. تنظیمات دسترسی Firebase باید بررسی شود.'
    );
    assert.equal(
      readableFirebaseError({ code: 'resource-exhausted' }),
      'ظرفیت موقت سرویس تکمیل شده است. لطفاً بعداً دوباره تلاش کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'app/google-profile-sync-timeout' }),
      'ورود Google انجام شد، اما همگام‌سازی پروفایل زمان‌بر شد. لطفاً دوباره تلاش کنید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'app/google-profile-sync-failed' }),
      'حساب Google ساخته شد، اما ذخیره پروفایل انجام نشد. اتصال و دسترسی Firestore باید بررسی شود.'
    );
  });

  it('returns safe messages for security and account state errors', () => {
    assert.equal(
      readableFirebaseError({ code: 'auth/requires-recent-login' }),
      'برای این تغییر امنیتی، ابتدا دوباره وارد حساب شوید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'auth/user-disabled' }),
      'این حساب غیرفعال شده است. لطفاً با مدیر سیستم تماس بگیرید.'
    );
    assert.equal(
      readableFirebaseError({ code: 'unknown/error' }),
      'عملیات احراز هویت انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با مدیر سیستم تماس بگیرید.'
    );
    assert.equal(
      readableFirebaseError(null),
      'عملیات احراز هویت انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با مدیر سیستم تماس بگیرید.'
    );
  });
});
