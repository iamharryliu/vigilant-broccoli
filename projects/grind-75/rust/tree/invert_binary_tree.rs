use crate::common::tree_node::TreeNode;
use std::cell::RefCell;
use std::rc::Rc;

pub fn invert_tree_iterative(root: Option<Rc<RefCell<TreeNode>>>) -> Option<Rc<RefCell<TreeNode>>> {
    let mut stack = vec![root.clone()];
    while let Some(entry) = stack.pop() {
        if let Some(node) = entry {
            let mut n = node.borrow_mut();
            let left = n.left.take();
            let right = n.right.take();
            n.left = right;
            n.right = left;
            stack.push(n.left.clone());
            stack.push(n.right.clone());
        }
    }
    root
}

pub fn invert_tree_recursive(root: Option<Rc<RefCell<TreeNode>>>) -> Option<Rc<RefCell<TreeNode>>> {
    if let Some(node) = &root {
        let mut n = node.borrow_mut();
        let left = invert_tree_recursive(n.left.take());
        let right = invert_tree_recursive(n.right.take());
        n.left = right;
        n.right = left;
    }
    root
}
