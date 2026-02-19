
export const success = (res, msg, data = {}) => {
  return res.status(200).send({
    success: 1,
    status_code: 200,
    message: msg,
    data: data,
  });
};

export const failed = (res, msg, data = {}, code = 400) => {
  return res.status(code).send({
    success: 0,
    status_code: code,
    message: msg,
    data: data,
  });
};