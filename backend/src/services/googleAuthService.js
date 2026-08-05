/**
 *  This file connects  to googleo auth service
 */

import axios from "axios";
import config from "../config/config.js";
import { throwError } from "./errorService.js";

export const exchangeCodeForTokens = async (code) => {
  try {
    const params = new URLSearchParams({
      code: code,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: config.google.redirectUri,
      grant_type: "authorization_code",
    });

    const response = await axios.post(
      config.google.tokenUri,
      params.toString(),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error(
      "Google token exchange error:",
      error.response?.data || error.message,
    );
    throwError(401, "Failed to authenticate with Google");
  }
};

export const getGoogleUserInfo = async (accessToken) => {
  try {
    const response = await axios.get(config.google.userInfoUri, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error(
      "Google user info error:",
      error.response?.data || error.message,
    );
    throwError(401, "Failed to get user info from Google");
  }
};
