use crate::common::list_node::ListNode;

pub fn merge_two_lists(
    mut list1: Option<Box<ListNode>>,
    mut list2: Option<Box<ListNode>>,
) -> Option<Box<ListNode>> {
    let mut dummy = Box::new(ListNode::new(0));
    let mut curr = &mut dummy;
    while list1.is_some() && list2.is_some() {
        let take_first = list1.as_ref().unwrap().val < list2.as_ref().unwrap().val;
        let source = if take_first { &mut list1 } else { &mut list2 };
        let mut node = source.take().unwrap();
        *source = node.next.take();
        curr.next = Some(node);
        curr = curr.next.as_mut().unwrap();
    }
    curr.next = list1.or(list2);
    dummy.next
}
