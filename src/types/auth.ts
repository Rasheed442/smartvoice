export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthUser {
  id?: string;
  email?: string;
  name?: string;
  role?: string;
  [key: string]: unknown;
}

export interface LoginResponseData {
  token?: string;
  accessToken?: string;
  access_token?: string;
  user?: AuthUser;
  [key: string]: unknown;
}

