// Web 共用的 API 外層與分頁型別，對齊 docs/project/conventions.md。
// 各功能的 Request／Response 資料欄位留在對應 api/；型別宣告不代替執行期驗證。

// 成功外層；無資料時 T 可為 null，共用 Client 對外只回傳 data。
export type ApiSuccess<T> = {
  success: true;
  data: T;
};

// 失敗外層；code 供程式與語系判斷，HTTP 狀態碼由 response.status 取得。
export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

// success 是辨識成功／失敗的欄位；此型別描述伺服器回應，非 http.get 的回傳外層。
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

// 分頁物件放在成功回應的 data 內；items 的項目型別由各功能指定。
export type PaginatedData<T> = {
  items: T[];
  total: number; // 符合查詢條件的總筆數，非本頁筆數。
  page: number; // 目前頁碼，從 1 開始。
  pageSize: number; // 每頁筆數；上限與預設值依 API 共用規範。
};
