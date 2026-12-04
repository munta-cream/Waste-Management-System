declare module 'axios' {
  export type AxiosRequestConfig = any;
  export type AxiosResponse<T = any> = { data: T; [key: string]: any };
  export type AxiosError = any;

  interface AxiosInstance {
    [key: string]: any;
  }

  const axios: AxiosInstance;
  export default axios;
}

