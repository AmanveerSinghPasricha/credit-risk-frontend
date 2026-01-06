const API_URL = "https://credit-risk-backend-msec.onrender.com/predict";

export async function predictCreditRisk(payload) {
  let response;
  let data = {};

  try {
    response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    // Try parsing JSON safely
    const text = await response.text();
    data = text ? JSON.parse(text) : {};
  } catch (err) {
    throw {
      type: "NETWORK_ERROR",
      message: "Unable to reach server. Please try again."
    };
  }

  // Rate limit
  if (response.status === 429) {
    throw {
      type: "RATE_LIMIT",
      message:
        data.message ||
        "Too many requests. Please wait a moment before trying again."
    };
  }

  // Other backend errors
  if (!response.ok) {
    throw {
      type: "API_ERROR",
      message: data.message || "Prediction failed. Please try again."
    };
  }

  return data;
}
