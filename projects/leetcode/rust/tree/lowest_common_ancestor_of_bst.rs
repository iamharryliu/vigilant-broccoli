use crate::common::tree_node::TreeNode;
use std::cell::RefCell;
use std::rc::Rc;

pub fn lowest_common_ancestor_iterative(
    root: Option<Rc<RefCell<TreeNode>>>,
    p: Option<Rc<RefCell<TreeNode>>>,
    q: Option<Rc<RefCell<TreeNode>>>,
) -> Option<Rc<RefCell<TreeNode>>> {
    let p_val = p.as_ref()?.borrow().val;
    let q_val = q.as_ref()?.borrow().val;
    let mut curr = root;
    while let Some(node) = curr {
        let val = node.borrow().val;
        if p_val < val && q_val < val {
            curr = node.borrow().left.clone();
        } else if val < p_val && val < q_val {
            curr = node.borrow().right.clone();
        } else {
            return Some(node);
        }
    }
    None
}

pub fn lowest_common_ancestor_recursive(
    root: Option<Rc<RefCell<TreeNode>>>,
    p: Option<Rc<RefCell<TreeNode>>>,
    q: Option<Rc<RefCell<TreeNode>>>,
) -> Option<Rc<RefCell<TreeNode>>> {
    let p_val = p.as_ref()?.borrow().val;
    let q_val = q.as_ref()?.borrow().val;
    let node = root?;
    let val = node.borrow().val;
    if p_val < val && q_val < val {
        let left = node.borrow().left.clone();
        lowest_common_ancestor_recursive(left, p, q)
    } else if val < p_val && val < q_val {
        let right = node.borrow().right.clone();
        lowest_common_ancestor_recursive(right, p, q)
    } else {
        Some(node)
    }
}
