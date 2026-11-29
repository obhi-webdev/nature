import api from "./client";

const fetchPublicProduct = async () => {
  const { data } = await api.get("/products/public");
  return data.product;
};

export const getAdminProduct = async () => {
  const { data } = await api.get("/products/admin");
  return data.product;
};


// ARISHA_PRODUCT_REQUEST_DEDUP

let pendingPublicProduct = null;

export function getPublicProduct() {

  if (pendingPublicProduct) {
    return pendingPublicProduct;
  }

  pendingPublicProduct = fetchPublicProduct()
    .finally(() => {
      pendingPublicProduct = null;
    });

  return pendingPublicProduct;
}
