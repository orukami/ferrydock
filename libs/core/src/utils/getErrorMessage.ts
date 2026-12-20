export type GetErrorMessageArgs = {
  error: unknown;
};

export const getErrorMessage = ({ error }: GetErrorMessageArgs) => {
  return error instanceof Error ? error.message : String(error);
};
