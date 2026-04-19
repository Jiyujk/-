export default function BannedPage() {
  return (
    <div className="max-w-md mx-auto mt-20 text-center">
      <div className="text-6xl mb-4">🚫</div>
      <h1 className="text-2xl font-bold text-red-600 mb-4">접근이 차단되었습니다</h1>
      <p className="text-gray-600 mb-6">
        귀하의 IP 또는 계정이 뻘문서 작성으로 인해 차단되었습니다.
        <br />
        문의가 필요한 경우 관리자에게 연락하세요.
      </p>
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
        부적절한 콘텐츠 작성은 IP 영구 차단의 원인이 됩니다.
      </div>
    </div>
  );
}
