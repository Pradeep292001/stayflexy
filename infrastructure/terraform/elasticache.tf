resource "aws_elasticache_subnet_group" "redis" {
  name       = "${var.project_name}-redis-subnet-group-${var.environment}"
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_security_group" "redis" {
  name        = "${var.project_name}-sg-redis-${var.environment}"
  description = "Security group for ElastiCache Redis replication group"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "Allow Redis traffic from private subnets"
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = aws_subnet.private[*].cidr_block
  }

  egress {
    from_port        = 0
    to_port          = 0
    protocol         = "-1"
    cidr_blocks      = ["0.0.0.0/0"]
    ipv6_cidr_blocks = ["::/0"]
  }

  tags = {
    Environment = var.environment
  }
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id          = "${var.project_name}-redis-${var.environment}"
  replication_group_description = "Redis replication group for Smartflexi cache, sessions, and locking"
  node_type                     = var.elasticache_node_type
  port                          = 6379
  parameter_group_name          = "default.redis7"
  automatic_failover_enabled    = true
  multi_az_enabled              = true
  num_cache_clusters            = 3
  subnet_group_name             = aws_elasticache_subnet_group.redis.name
  security_group_ids            = [aws_security_group.redis.id]

  at_rest_encryption_enabled    = true
  transit_encryption_enabled   = true
  auth_token                    = "RedisSuperSecureAuthToken1234!" # In production, inject via external vault secrets

  tags = {
    Environment = var.environment
  }
}
