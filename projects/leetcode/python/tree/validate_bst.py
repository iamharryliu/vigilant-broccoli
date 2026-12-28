class Solution:
    @classmethod
    def isValidBST(self, root, ceiling=float("inf"), floor=float("-inf")):
        if not root:
            return True
        if root.val <= floor or root.val >= ceiling:
            return False
        leftSideValid = self.isValidBST(root.left, root.val, floor)
        rightSideValid = self.isValidBST(root.right, ceiling, root.val)
        return leftSideValid and rightSideValid


"""
Time Complexity - O(n)
Space Complexity - O(logn)
"""
