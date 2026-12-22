/**
 * DB 함수와 트리거가 돌려주는 영어 오류 코드를 화면 문구로 바꾼다.
 * 코드는 supabase/migrations의 raise exception과 같다.
 */
const MESSAGES: Record<string, string> = {
  not_signed_in: "로그인한 뒤에 다시 해 주세요.",
  invalid_invite: "초대 링크가 바뀌었어요. 새 링크를 받아 주세요.",
  class_full: "자리가 다 찼어요. 링크를 보내 준 분에게 알려 주세요.",
  invalid_name: "이름을 한글 2~4글자로 적어 주세요",
  not_approved: "아직 승인 전이에요. 조금 뒤에 다시 확인해 주세요.",
  left_member: "다시 들어오려면 지혜님에게 알려 주세요.",
  app_closed: "훈련이 끝나서 지금은 볼 수만 있어요.",
  record_photo_required: "기록 캡처를 1장 이상 올려 주세요.",
  race_no_swap: "대회는 대회 날 기록으로만 올릴 수 있어요.",
  outside_swap_window: "뛴 날의 앞뒤 한 주 숙제까지만 고를 수 있어요.",
  future_run_date: "뛴 날짜는 오늘까지 고를 수 있어요.",
  rest_not_allowed: "휴식 날에는 숙제 기록을 올리지 않아요. 개인 러닝으로 올려 주세요.",
  homework_has_records: "기록이 올라온 숙제는 지울 수 없어요. 내용만 고쳐 주세요.",
  not_found_or_not_allowed: "내가 올린 기록만 고칠 수 있어요.",
  coach_only: "숙제는 코치님만 등록할 수 있어요.",
  date_outside_week: "같은 주 안에서만 요일을 옮길 수 있어요.",
  homework_not_in_week: "같은 주 안에서만 요일을 옮길 수 있어요.",
  week_started: "이미 시작한 주라 요일은 옮길 수 없어요. 내용과 종류만 고칠 수 있어요.",
  color_taken: "방금 다른 멤버가 이 컬러를 골랐어요. 남은 컬러 중에서 골라 주세요.",
  color_already_chosen: "이미 컬러를 골랐어요.",
};

/** 같은 숙제를 두 번 올렸을 때 (submissions_one_per_homework) */
const DUPLICATE = "이미 올린 숙제예요. 내 기록에서 고쳐 주세요.";

/** 12월 6일 첫 훈련을 두 번 올리거나 숙제에 연결하려 할 때 */
const FIRST_TRAINING_DONE = "첫 훈련은 이미 올렸어요. 내 기록에서 고쳐 주세요.";
const FIRST_TRAINING_NO_HOMEWORK = "12월 6일 기록은 첫 훈련으로만 올릴 수 있어요.";

export const UNKNOWN_ERROR = "저장하지 못했어요. 잠시 뒤에 다시 해 주세요.";

/** Supabase 오류(PostgrestError, StorageError, Error)나 코드 문자열을 화면 문구로 */
export function errorMessage(error: unknown): string {
  const text =
    typeof error === "string"
      ? error
      : error && typeof error === "object" && "message" in error
        ? String((error as { message: unknown }).message)
        : "";
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  if (code === "23505" && text.includes("submissions_one_per_homework")) return DUPLICATE;
  if (code === "23505" && text.includes("submissions_one_first_training")) {
    return FIRST_TRAINING_DONE;
  }
  if (code === "23514" && text.includes("submissions_first_training_no_homework")) {
    return FIRST_TRAINING_NO_HOMEWORK;
  }
  return MESSAGES[text.trim()] ?? UNKNOWN_ERROR;
}

/** 화면에 보여줄 문구를 담은 오류. 저장소의 쓰기 함수가 실패하면 이걸 던진다. */
export class ActionError extends Error {}

export function toActionError(error: unknown): ActionError {
  return error instanceof ActionError ? error : new ActionError(errorMessage(error));
}
