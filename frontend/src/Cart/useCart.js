import { useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
export function useCart() {
  const state = useSelector((s) => s.cart),
    dispatch = useDispatch();
  const actions = useMemo(
    () => ({
      add: (item) => dispatch({ type: "ADD", item }),
      setQty: (key, qty) => dispatch({ type: "QTY", key, qty }),
      remove: (key) => dispatch({ type: "REMOVE", key }),
      undoRemove: () => dispatch({ type: "UNDO" }),
      dismissUndo: () => dispatch({ type: "DISMISS_UNDO" }),
      clear: () => dispatch({ type: "CLEAR" }),
    }),
    [dispatch],
  );
  return {
    ...state,
    ...actions,
    count: state.items.reduce((n, i) => n + i.qty, 0),
  };
}
