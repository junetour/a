/*
 * 상현투어 사이트 설정
 * ------------------------------------------------------------
 * Supabase(데이터베이스)를 연결하면 실제 운영 모드로 바뀝니다.
 * 비워 두면 "데모 모드"로 동작합니다. (이 브라우저에만 저장됨)
 *
 * 1) https://supabase.com 에서 프로젝트를 만든다
 * 2) SQL Editor 에서 supabase/schema.sql 을 실행한다
 * 3) Project Settings > API 의 Project URL 과 anon public key 를 아래에 넣는다
 *    (anon key 는 공개용 키라 여기에 넣어도 됩니다. service_role 키는 절대 넣지 마세요)
 */
window.SH_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  // 화면에 보이는 회사 기본 정보 (관리자 > 회사 정보 설정에서 덮어쓸 수 있음)
  COMPANY: {
    name: '상현투어',
    nameEn: 'SANGHYUN TOUR',
    phone: '[대표번호]',
    kakao: '[카카오톡 채널]',
    hours: '평일 09:00~18:00',
    ceo: '[대표자명]',
    bizNo: '[사업자등록번호]',
    tourNo: '[관광사업등록번호]',
    mailOrderNo: '[통신판매업신고번호]',
    insurance: '[영업보증보험]',
    address: '[회사 주소]',
    email: '[이메일]',
    privacyOfficer: '[개인정보 보호책임자]'
  }
};
